/**
 * Per-visitor limits (fixed windows), checked and counted atomically:
 * default 5 questions per 5 minutes and 20 per UTC day, per salted IP hash.
 * Also used to lock evaluation sign-in after repeated failures.
 */
import type { Redis } from "@upstash/redis";

export type LimitWindow = { key: string; limit: number; ttlSec: number };
export type LimitResult = { ok: true } | { ok: false; windowIndex: number };

export interface Limiter {
  /** Counts a hit in every window only if all windows are under their limits. */
  hit(windows: LimitWindow[]): Promise<LimitResult>;
  /** Reads whether any window is already at its limit, without counting. */
  blocked(windows: LimitWindow[]): Promise<boolean>;
  /** Counts a hit unconditionally (used to record failed sign-ins). */
  count(windows: LimitWindow[]): Promise<void>;
}

export function visitorWindows(prefix: string, visitor: string, nowMs: number, per5Min: number, perDay: number): LimitWindow[] {
  const fiveMin = Math.floor(nowMs / 300_000);
  const day = new Date(nowMs).toISOString().slice(0, 10);
  return [
    { key: `${prefix}rl:5m:${fiveMin}:${visitor}`, limit: per5Min, ttlSec: 600 },
    { key: `${prefix}rl:day:${day}:${visitor}`, limit: perDay, ttlSec: 172800 },
  ];
}

/** Which limit stopped a question, for the visitor-facing message. */
export type LimitKind = "temporary" | "visitor_daily" | "site_daily";
export type LimitInfo = { kind: LimitKind; retryAtMs: number };

/** When a limit resets: the end of the current fixed 5-minute window, or the next UTC midnight. */
export function limitResetMs(kind: LimitKind, nowMs: number): number {
  if (kind === "temporary") return (Math.floor(nowMs / 300_000) + 1) * 300_000;
  const d = new Date(nowMs);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}

const HIT_LUA = `
for i = 1, #KEYS do
  local c = tonumber(redis.call('GET', KEYS[i]) or '0')
  if c >= tonumber(ARGV[(i - 1) * 2 + 1]) then return i end
end
for i = 1, #KEYS do
  local c = redis.call('INCR', KEYS[i])
  if c == 1 then redis.call('EXPIRE', KEYS[i], tonumber(ARGV[(i - 1) * 2 + 2])) end
end
return 0
`;

export class RedisLimiter implements Limiter {
  constructor(private redis: Redis) {}
  async hit(w: LimitWindow[]): Promise<LimitResult> {
    const args = w.flatMap((x) => [String(x.limit), String(x.ttlSec)]);
    const r = Number(await this.redis.eval(HIT_LUA, w.map((x) => x.key), args));
    return r === 0 ? { ok: true } : { ok: false, windowIndex: r - 1 };
  }
  async blocked(w: LimitWindow[]) {
    const vals = await Promise.all(w.map((x) => this.redis.get<number>(x.key)));
    return vals.some((v, i) => Number(v || 0) >= w[i].limit);
  }
  async count(w: LimitWindow[]) {
    for (const x of w) {
      const c = await this.redis.incr(x.key);
      if (c === 1) await this.redis.expire(x.key, x.ttlSec);
    }
  }
}

export class MemoryLimiter implements Limiter {
  private m = new Map<string, number>();
  async hit(w: LimitWindow[]): Promise<LimitResult> {
    for (let i = 0; i < w.length; i++) if ((this.m.get(w[i].key) || 0) >= w[i].limit) return { ok: false, windowIndex: i };
    for (const x of w) this.m.set(x.key, (this.m.get(x.key) || 0) + 1);
    return { ok: true };
  }
  async blocked(w: LimitWindow[]) {
    return w.some((x) => (this.m.get(x.key) || 0) >= x.limit);
  }
  async count(w: LimitWindow[]) {
    for (const x of w) this.m.set(x.key, (this.m.get(x.key) || 0) + 1);
  }
}
