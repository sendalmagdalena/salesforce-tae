import { NextResponse } from "next/server";
import { readConfig } from "@/lib/config";
import { getServerDeps, NO_STORE } from "@/lib/server";
import { evalAvailable, evalSignedIn } from "@/lib/eval/guard";
import { EVAL_QUESTIONS } from "@/lib/eval/questions";
import { ask } from "@/lib/ai/assistant";
import { SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { MODELS, isAllowedModel } from "@/lib/ai/models";
import { evalBudgetKeys, utcDay } from "@/lib/store/budget";
import { statsKey } from "@/lib/store/stats";
import { microToUsd, usdToMicro } from "@/lib/ai/cost";
import { isAllowedOrigin } from "@/lib/security/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const notFound = () => new NextResponse("Not found", { status: 404, headers: NO_STORE });

/** Evaluation budget status (signed-in only). */
export async function GET(req: Request) {
  if (!evalAvailable()) return notFound();
  if (!evalSignedIn(req)) return NextResponse.json({ error: "unauthorised" }, { status: 401, headers: NO_STORE });
  const config = readConfig();
  const { budget } = getServerDeps(config);
  let s;
  try {
    s = await budget.snapshot(evalBudgetKeys(config.redisPrefix), Date.now());
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: NO_STORE });
  }
  return NextResponse.json(
    { spentUsd: microToUsd(s.spentMicro), reservedUsd: microToUsd(s.reservedMicro), capUsd: config.evalSpendCapUsd, runs: s.questions, apiKeySet: !!config.apiKey },
    { headers: NO_STORE },
  );
}

/** Runs one evaluation question against one allowed model, through the same request flow as the site. */
export async function POST(req: Request) {
  if (!evalAvailable()) return notFound();
  const config = readConfig();
  if (!isAllowedOrigin(req.headers.get("origin"), config.allowedOrigins, config.vercelHosts)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403, headers: NO_STORE });
  }
  if (!evalSignedIn(req)) return NextResponse.json({ error: "unauthorised" }, { status: 401, headers: NO_STORE });
  if (!config.apiKey || !config.redisUrl) return NextResponse.json({ error: "not_configured" }, { status: 503, headers: NO_STORE });

  let body: { index?: unknown; model?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400, headers: NO_STORE });
  }
  const index = Number(body.index);
  const model = String(body.model || "");
  const q = EVAL_QUESTIONS[index];
  if (!q || !isAllowedModel(model)) return NextResponse.json({ error: "invalid_request" }, { status: 400, headers: NO_STORE });

  const deps = getServerDeps(config);
  let result;
  try {
    result = await ask(
    { llm: deps.llm, budget: deps.budget, stats: deps.stats, now: Date.now },
    {
      input: { question: q.q, lang: q.lang, history: [], questionId: null },
      model,
      prices: MODELS[model].prices,
      effort: config.effort,
      system: SYSTEM_PROMPT,
      budgetKeys: evalBudgetKeys(config.redisPrefix),
      questionLimit: 1000,
      capMicro: usdToMicro(config.evalSpendCapUsd),
      maxInputTokens: config.maxInputTokens,
      maxOutputTokens: config.maxOutputTokens,
      margin: config.reservationMargin,
      timeoutMs: config.requestTimeoutMs,
      keyTtlSec: 60 * 60 * 24 * 90,
      statsKey: statsKey(config.redisPrefix, "eval", utcDay(Date.now())),
    },
  );
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: NO_STORE });
  }
  const m = result.meta;
  return NextResponse.json(
    {
      n: q.n, area: q.area, lang: q.lang, question: q.q, must: q.must, mustNot: q.mustNot, model,
      status: result.status, fallbackReason: result.status === "fallback" ? result.reason : null,
      answer: result.answer, words: result.answer.split(/\s+/).filter(Boolean).length,
      stopReason: m.stopReason ?? null, latencyMs: m.latencyMs ?? null,
      inputTokens: m.usage?.input_tokens ?? null, cacheWriteTokens: m.usage?.cache_creation_input_tokens ?? null,
      cacheReadTokens: m.usage?.cache_read_input_tokens ?? null, outputTokens: m.usage?.output_tokens ?? null,
      thinkingTokens: m.usage?.thinking_tokens ?? null, countedInputTokens: m.countedInputTokens ?? null,
      reservedUsd: m.reservedMicro != null ? microToUsd(m.reservedMicro) : null,
      actualUsd: m.actualMicro != null ? microToUsd(m.actualMicro) : null,
    },
    { headers: NO_STORE },
  );
}
