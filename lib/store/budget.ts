/**
 * Atomic budget reservations.
 *
 * reserve(): one atomic step that (1) moves expired reservations into "spent" (a crashed request is
 * counted, never forgotten), (2) checks the question limit, (3) checks spent + reserved + this
 * reservation <= cap, and only then (4) counts the question and records the reservation.
 * Concurrent requests cannot both claim the last part of the budget.
 *
 * settle(): replaces a reservation with the actual cost. To keep a failed request's full
 * reservation as spent (billing unknown), settle with the reserved amount.
 * release(): removes a reservation and un-counts the question; only for requests never sent.
 */
import type { Redis } from "@upstash/redis";

export type BudgetKeys = { questions: string; spent: string; resAmounts: string; resExpiry: string };
export type ReserveArgs = {
  keys: BudgetKeys;
  nowMs: number;
  questionLimit: number;
  capMicro: number;
  amountMicro: number;
  id: string;
  reservationTtlMs: number;
  keyTtlSec: number;
};
export type ReserveResult = { ok: true } | { ok: false; reason: "question_limit" | "spend_cap" };

export interface BudgetStore {
  reserve(a: ReserveArgs): Promise<ReserveResult>;
  settle(keys: BudgetKeys, id: string, actualMicro: number): Promise<boolean>;
  release(keys: BudgetKeys, id: string): Promise<boolean>;
  snapshot(keys: BudgetKeys, nowMs: number): Promise<{ questions: number; spentMicro: number; reservedMicro: number }>;
}

export function siteBudgetKeys(prefix: string, day: string): BudgetKeys {
  const b = `${prefix}site:${day}:`;
  return { questions: b + "questions", spent: b + "spent_micro", resAmounts: b + "res_amounts", resExpiry: b + "res_expiry" };
}
export function evalBudgetKeys(prefix: string): BudgetKeys {
  const b = `${prefix}eval:`;
  return { questions: b + "questions", spent: b + "spent_micro", resAmounts: b + "res_amounts", resExpiry: b + "res_expiry" };
}
export const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

const RESERVE_LUA = `
local now = tonumber(ARGV[1])
local stale = redis.call('ZRANGEBYSCORE', KEYS[4], '-inf', now)
for _, rid in ipairs(stale) do
  local amt = tonumber(redis.call('HGET', KEYS[3], rid) or '0')
  redis.call('INCRBY', KEYS[2], amt)
  redis.call('HDEL', KEYS[3], rid)
  redis.call('ZREM', KEYS[4], rid)
end
local q = tonumber(redis.call('GET', KEYS[1]) or '0')
if q >= tonumber(ARGV[2]) then return {0, 'question_limit'} end
local spent = tonumber(redis.call('GET', KEYS[2]) or '0')
local reserved = 0
for _, v in ipairs(redis.call('HVALS', KEYS[3])) do reserved = reserved + tonumber(v) end
if spent + reserved + tonumber(ARGV[4]) > tonumber(ARGV[3]) then return {0, 'spend_cap'} end
redis.call('INCR', KEYS[1])
redis.call('HSET', KEYS[3], ARGV[5], ARGV[4])
redis.call('ZADD', KEYS[4], ARGV[6], ARGV[5])
for i = 1, 4 do redis.call('EXPIRE', KEYS[i], tonumber(ARGV[7])) end
return {1, 'ok'}
`;

const SETTLE_LUA = `
local amt = redis.call('HGET', KEYS[3], ARGV[1])
if not amt then return 0 end
redis.call('HDEL', KEYS[3], ARGV[1])
redis.call('ZREM', KEYS[4], ARGV[1])
redis.call('INCRBY', KEYS[2], tonumber(ARGV[2]))
return 1
`;

const RELEASE_LUA = `
local amt = redis.call('HGET', KEYS[3], ARGV[1])
if not amt then return 0 end
redis.call('HDEL', KEYS[3], ARGV[1])
redis.call('ZREM', KEYS[4], ARGV[1])
local q = tonumber(redis.call('GET', KEYS[1]) or '0')
if q > 0 then redis.call('DECR', KEYS[1]) end
return 1
`;

const keyList = (k: BudgetKeys) => [k.questions, k.spent, k.resAmounts, k.resExpiry];

export class RedisBudgetStore implements BudgetStore {
  constructor(private redis: Redis) {}
  async reserve(a: ReserveArgs): Promise<ReserveResult> {
    const r = (await this.redis.eval(RESERVE_LUA, keyList(a.keys), [
      String(a.nowMs), String(a.questionLimit), String(a.capMicro), String(Math.ceil(a.amountMicro)),
      a.id, String(a.nowMs + a.reservationTtlMs), String(a.keyTtlSec),
    ])) as [number, string];
    return Number(r[0]) === 1 ? { ok: true } : { ok: false, reason: r[1] as "question_limit" | "spend_cap" };
  }
  async settle(keys: BudgetKeys, id: string, actualMicro: number) {
    return Number(await this.redis.eval(SETTLE_LUA, keyList(keys), [id, String(Math.ceil(actualMicro))])) === 1;
  }
  async release(keys: BudgetKeys, id: string) {
    return Number(await this.redis.eval(RELEASE_LUA, keyList(keys), [id])) === 1;
  }
  async snapshot(keys: BudgetKeys, _nowMs: number) {
    const [q, s, vals] = await Promise.all([
      this.redis.get<number>(keys.questions),
      this.redis.get<number>(keys.spent),
      this.redis.hvals(keys.resAmounts) as Promise<unknown[]>,
    ]);
    return {
      questions: Number(q || 0),
      spentMicro: Number(s || 0),
      reservedMicro: (vals || []).reduce((t: number, v) => t + Number(v), 0),
    };
  }
}

/** In-memory implementation with identical semantics, used by the automated tests. */
export class MemoryBudgetStore implements BudgetStore {
  private q = new Map<string, number>();
  private spent = new Map<string, number>();
  private res = new Map<string, Map<string, { amount: number; expires: number }>>();
  private bucket(k: BudgetKeys) {
    if (!this.res.has(k.resAmounts)) this.res.set(k.resAmounts, new Map());
    return this.res.get(k.resAmounts)!;
  }
  private expire(k: BudgetKeys, now: number) {
    const b = this.bucket(k);
    for (const [id, r] of b) {
      if (r.expires <= now) {
        this.spent.set(k.spent, (this.spent.get(k.spent) || 0) + r.amount);
        b.delete(id);
      }
    }
  }
  async reserve(a: ReserveArgs): Promise<ReserveResult> {
    this.expire(a.keys, a.nowMs);
    const q = this.q.get(a.keys.questions) || 0;
    if (q >= a.questionLimit) return { ok: false, reason: "question_limit" };
    const b = this.bucket(a.keys);
    const reserved = [...b.values()].reduce((t, r) => t + r.amount, 0);
    const amount = Math.ceil(a.amountMicro);
    if ((this.spent.get(a.keys.spent) || 0) + reserved + amount > a.capMicro) return { ok: false, reason: "spend_cap" };
    this.q.set(a.keys.questions, q + 1);
    b.set(a.id, { amount, expires: a.nowMs + a.reservationTtlMs });
    return { ok: true };
  }
  async settle(k: BudgetKeys, id: string, actualMicro: number) {
    const b = this.bucket(k);
    if (!b.has(id)) return false;
    b.delete(id);
    this.spent.set(k.spent, (this.spent.get(k.spent) || 0) + Math.ceil(actualMicro));
    return true;
  }
  async release(k: BudgetKeys, id: string) {
    const b = this.bucket(k);
    if (!b.has(id)) return false;
    b.delete(id);
    this.q.set(k.questions, Math.max(0, (this.q.get(k.questions) || 0) - 1));
    return true;
  }
  async snapshot(k: BudgetKeys, nowMs: number) {
    this.expire(k, nowMs);
    return {
      questions: this.q.get(k.questions) || 0,
      spentMicro: this.spent.get(k.spent) || 0,
      reservedMicro: [...this.bucket(k).values()].reduce((t, r) => t + r.amount, 0),
    };
  }
}
