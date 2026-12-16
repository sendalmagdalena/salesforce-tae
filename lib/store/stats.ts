/**
 * Daily monitoring counters, readable in the Upstash dashboard (Data Browser) under
 * <prefix>stats:<UTC day>. Question text is never stored.
 */
import type { Redis } from "@upstash/redis";

export type StatFields = Record<string, number>;

export interface StatsSink {
  add(key: string, fields: StatFields): Promise<void>;
}

export const statsKey = (prefix: string, scope: "site" | "eval", day: string) => `${prefix}stats:${scope}:${day}`;

export class RedisStats implements StatsSink {
  constructor(private redis: Redis) {}
  async add(key: string, fields: StatFields) {
    try {
      const p = this.redis.pipeline();
      for (const [f, v] of Object.entries(fields)) if (v) p.hincrby(key, f, Math.round(v));
      p.expire(key, 60 * 60 * 24 * 90);
      await p.exec();
    } catch {
      // Monitoring must never break an answer.
    }
  }
}

export class MemoryStats implements StatsSink {
  data = new Map<string, StatFields>();
  async add(key: string, fields: StatFields) {
    const cur = this.data.get(key) || {};
    for (const [f, v] of Object.entries(fields)) cur[f] = (cur[f] || 0) + v;
    this.data.set(key, cur);
  }
}
