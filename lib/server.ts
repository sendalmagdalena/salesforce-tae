/** Server-only wiring of real dependencies (Redis, Anthropic) from configuration. */
import "server-only";
import { Redis } from "@upstash/redis";
import { readConfig, type Config } from "./config";
import { AnthropicClient } from "./ai/anthropic";
import { RedisBudgetStore } from "./store/budget";
import { RedisLimiter } from "./store/ratelimit";
import { RedisStats } from "./store/stats";

export function getServerDeps(config: Config = readConfig()) {
  const redis = new Redis({ url: config.redisUrl, token: config.redisToken });
  return {
    config,
    redis,
    llm: new AnthropicClient(config.apiKey),
    budget: new RedisBudgetStore(redis),
    limiter: new RedisLimiter(redis),
    stats: new RedisStats(redis),
  };
}

export const NO_STORE = { "Cache-Control": "no-store" };
