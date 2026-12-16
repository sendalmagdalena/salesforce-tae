/**
 * The request flow for one question, with every dependency injected so it can be tested with mocks.
 *
 *  1. Per-visitor rate limit (site only)        -> fallback if exceeded
 *  2. Count tokens of the COMPLETE request        (instructions + evidence + history + question)
 *     using the free counting endpoint; conservative local estimate if that fails
 *  3. Trim oldest history until within the input cap -> fallback if still too long
 *  4. Atomic worst-case reservation (questions + spend cap) -> fallback if refused
 *  5. ONE model call, no retries
 *  6. Settle: actual cost from the usage report; on any error after sending, keep the full reservation
 *  7. Show the answer only if it completed normally (stop reason "end_turn"); otherwise fallback
 */
import { randomUUID } from "node:crypto";
import type { LlmClient, LlmUsage } from "./anthropic";
import type { ModelId, Prices } from "./models";
import { reservationMicro, actualCostMicro, estimateTokens } from "./cost";
import { fallbackAnswer, type FallbackReason } from "./fallback";
import type { BudgetKeys, BudgetStore } from "../store/budget";
import { limitResetMs, type Limiter, type LimitInfo, type LimitWindow } from "../store/ratelimit";
import type { StatsSink } from "../store/stats";
import type { AskInput, Turn } from "../security/request";
import type { Effort } from "../config";

export type AskDeps = {
  llm: LlmClient;
  budget: BudgetStore;
  limiter?: Limiter;
  stats?: StatsSink;
  now: () => number;
};

export type AskArgs = {
  input: AskInput;
  model: ModelId;
  prices: Prices;
  effort: Effort;
  system: string;
  budgetKeys: BudgetKeys;
  questionLimit: number;
  capMicro: number;
  maxInputTokens: number;
  maxOutputTokens: number;
  margin: number;
  timeoutMs: number;
  keyTtlSec: number;
  rateWindows?: LimitWindow[];
  statsKey?: string;
};

export type AskMeta = {
  model: ModelId;
  countedInputTokens?: number;
  countMethod?: "api" | "estimate";
  reservedMicro?: number;
  actualMicro?: number;
  usage?: LlmUsage;
  stopReason?: string | null;
  latencyMs?: number;
  historyTrimmedTurns?: number;
  error?: string;
};

export type AskResult =
  | { status: "ok"; answer: string; meta: AskMeta }
  | { status: "fallback"; reason: FallbackReason; answer: string; source: string | null; prepared: boolean; limit?: LimitInfo; meta: AskMeta };

const RESERVATION_TTL_MS = 10 * 60 * 1000;

function fallback(reason: FallbackReason, input: AskInput, meta: AskMeta, limit?: LimitInfo): AskResult {
  const f = fallbackAnswer(reason, input.lang, input.questionId);
  return { status: "fallback", reason, ...f, ...(limit ? { limit } : {}), meta };
}

async function countTokens(deps: AskDeps, model: ModelId, system: string, messages: Turn[]) {
  try {
    return { tokens: await deps.llm.countTokens(model, system, messages), method: "api" as const };
  } catch {
    const text = system + messages.map((m) => m.content).join("");
    return { tokens: estimateTokens(text), method: "estimate" as const };
  }
}

export async function ask(deps: AskDeps, a: AskArgs): Promise<AskResult> {
  const { input } = a;
  const meta: AskMeta = { model: a.model };
  const stat = (fields: Record<string, number>) => (a.statsKey && deps.stats ? deps.stats.add(a.statsKey, fields) : Promise.resolve());

  // 1. Per-visitor limit
  if (deps.limiter && a.rateWindows) {
    const rl = await deps.limiter.hit(a.rateWindows);
    if (!rl.ok) {
      await stat({ rate_limited: 1 });
      // Windows are [5-minute, daily] (see visitorWindows). A refused hit is not counted.
      const kind = rl.windowIndex === 0 ? "temporary" : "visitor_daily";
      return fallback("rate_limited", input, meta, { kind, retryAtMs: limitResetMs(kind, deps.now()) });
    }
  }

  // 2–3. Count the complete request; trim oldest history to fit the cap
  let history = [...input.history];
  // The visitor's EN/PL choice is passed to the model as a short site note after the question.
  const question = `${input.question}\n\n(Answer language: ${input.lang === "pl" ? "Polish" : "English"})`;
  let messages: Turn[] = [...history, { role: "user", content: question }];
  let counted = await countTokens(deps, a.model, a.system, messages);
  let trimmed = 0;
  while (counted.tokens > a.maxInputTokens && history.length >= 2) {
    history = history.slice(2);
    trimmed += 2;
    messages = [...history, { role: "user", content: question }];
    counted = await countTokens(deps, a.model, a.system, messages);
  }
  meta.countedInputTokens = counted.tokens;
  meta.countMethod = counted.method;
  meta.historyTrimmedTurns = trimmed;
  if (counted.tokens > a.maxInputTokens) {
    await stat({ fallback_too_long: 1 });
    return fallback("too_long", input, meta);
  }

  // 4. Atomic worst-case reservation
  const reserve = reservationMicro(counted.tokens, a.margin, a.maxOutputTokens, a.prices);
  meta.reservedMicro = reserve;
  const id = randomUUID();
  const r = await deps.budget.reserve({
    keys: a.budgetKeys,
    nowMs: deps.now(),
    questionLimit: a.questionLimit,
    capMicro: a.capMicro,
    amountMicro: reserve,
    id,
    reservationTtlMs: RESERVATION_TTL_MS,
    keyTtlSec: a.keyTtlSec,
  });
  if (!r.ok) {
    await stat({ [`fallback_${r.reason}`]: 1 });
    return fallback(r.reason, input, meta, { kind: "site_daily", retryAtMs: limitResetMs("site_daily", deps.now()) });
  }

  // 5. One call, no retries
  const started = deps.now();
  let result;
  try {
    result = await deps.llm.create({ model: a.model, system: a.system, messages, maxTokens: a.maxOutputTokens, effort: a.effort, timeoutMs: a.timeoutMs });
  } catch (e) {
    // 6a. Sent but failed: billing cannot be confirmed, so the full reservation stays as spent.
    meta.latencyMs = deps.now() - started;
    meta.error = e instanceof Error ? e.name : "error";
    meta.actualMicro = reserve;
    await deps.budget.settle(a.budgetKeys, id, reserve);
    await stat({ errors: 1, cost_micro: reserve });
    return fallback("error", input, meta);
  }

  // 6b. Settle at actual cost
  meta.latencyMs = deps.now() - started;
  meta.usage = result.usage;
  meta.stopReason = result.stopReason;
  const actual = actualCostMicro(result.usage, a.prices);
  meta.actualMicro = actual;
  await deps.budget.settle(a.budgetKeys, id, actual);
  await stat({
    questions: 1,
    input_tokens: result.usage.input_tokens,
    cache_write_tokens: result.usage.cache_creation_input_tokens || 0,
    cache_read_tokens: result.usage.cache_read_input_tokens || 0,
    output_tokens: result.usage.output_tokens,
    thinking_tokens: result.usage.thinking_tokens,
    cost_micro: actual,
    [`stop_${result.stopReason || "none"}`]: 1,
  });

  // 7. Only complete answers are shown
  if (result.stopReason !== "end_turn") {
    const reason: FallbackReason =
      result.stopReason === "max_tokens" ? "max_tokens"
        : result.stopReason === "model_context_window_exceeded" ? "model_context_window_exceeded"
          : result.stopReason === "refusal" ? "refusal" : "other_stop";
    return fallback(reason, input, meta);
  }
  if (!result.text) return fallback("empty", input, meta);
  return { status: "ok", answer: result.text, meta };
}
