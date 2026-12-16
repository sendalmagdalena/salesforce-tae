/** Server-side configuration. Read only on the server; nothing here is sent to the browser. */
import { MODELS, isAllowedModel, type ModelId } from "./ai/models";

const num = (v: string | undefined, d: number) => {
  const n = Number(v);
  return v !== undefined && v !== "" && Number.isFinite(n) && n >= 0 ? n : d;
};
const optNum = (v: string | undefined) => {
  const n = Number(v);
  return v !== undefined && v !== "" && Number.isFinite(n) && n >= 0 ? n : undefined;
};

export type Effort = "low" | "medium" | "high";

export function readConfig(env: Record<string, string | undefined> = process.env) {
  const model = (env.ANTHROPIC_MODEL || "claude-sonnet-5-5").trim();
  const effortRaw = (env.AI_EFFORT || "medium").trim();
  // Thinking is switched off; both models only allow that at "high" effort or below.
  const effort: Effort = effortRaw === "low" || effortRaw === "high" ? effortRaw : "medium";
  const base = isAllowedModel(model) ? MODELS[model as ModelId].prices : undefined;
  const prices = base && {
    input: optNum(env.AI_PRICE_INPUT_PER_MTOK) ?? base.input,
    output: optNum(env.AI_PRICE_OUTPUT_PER_MTOK) ?? base.output,
    cacheWrite: optNum(env.AI_PRICE_CACHE_WRITE_PER_MTOK) ?? base.cacheWrite,
    cacheRead: optNum(env.AI_PRICE_CACHE_READ_PER_MTOK) ?? base.cacheRead,
  };
  return {
    aiEnabled: env.AI_ENABLED === "true",
    apiKey: env.ANTHROPIC_API_KEY || "",
    model,
    modelAllowed: isAllowedModel(model),
    prices,
    effort,
    dailyQuestionLimit: num(env.AI_DAILY_QUESTION_LIMIT, 50),
    dailySpendCapUsd: num(env.AI_DAILY_SPEND_CAP_USD, 3),
    maxInputTokens: num(env.AI_MAX_INPUT_TOKENS, 10000),
    maxOutputTokens: num(env.AI_MAX_OUTPUT_TOKENS, 1500),
    reservationMargin: Math.max(1, num(env.AI_RESERVATION_MARGIN, 1.05)),
    requestTimeoutMs: num(env.AI_REQUEST_TIMEOUT_MS, 30000),
    perVisitor5Min: num(env.RATE_LIMIT_PER_VISITOR_5MIN, 5),
    perVisitorDay: num(env.RATE_LIMIT_PER_VISITOR_DAY, 20),
    redisUrl: env.UPSTASH_REDIS_REST_URL || "",
    redisToken: env.UPSTASH_REDIS_REST_TOKEN || "",
    redisPrefix: env.REDIS_KEY_PREFIX || "fullcircle:",
    ipHashSalt: env.IP_HASH_SALT || "",
    allowedOrigins: (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
    vercelHosts: [env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean) as string[],
    evalEnabled: env.EVAL_ENABLED === "true",
    evalAdminToken: env.EVAL_ADMIN_TOKEN || "",
    evalSessionSecret: env.EVAL_SESSION_SECRET || "",
    evalSpendCapUsd: num(env.AI_EVAL_SPEND_CAP_USD, 5),
  };
}

export type Config = ReturnType<typeof readConfig>;

/** Everything the live assistant needs. Missing pieces mean the assistant shows fallback answers. */
export function assistantReady(c: Config): boolean {
  return c.aiEnabled && c.modelAllowed && !!c.apiKey && !!c.redisUrl && !!c.redisToken && !!c.ipHashSalt && !!c.prices;
}
