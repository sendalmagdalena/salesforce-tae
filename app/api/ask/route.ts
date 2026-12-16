import { NextResponse } from "next/server";
import { readConfig, assistantReady } from "@/lib/config";
import { getServerDeps, NO_STORE } from "@/lib/server";
import { ask } from "@/lib/ai/assistant";
import { SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { fallbackAnswer } from "@/lib/ai/fallback";
import { siteBudgetKeys, utcDay } from "@/lib/store/budget";
import { visitorWindows } from "@/lib/store/ratelimit";
import { statsKey } from "@/lib/store/stats";
import { usdToMicro } from "@/lib/ai/cost";
import { clientIp, isAllowedOrigin, parseAskBody, rejectionLog, visitorId } from "@/lib/security/request";
import type { ModelId } from "@/lib/ai/models";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Lets the page know whether live answers are available. Reveals no configuration. */
export async function GET() {
  return NextResponse.json({ live: assistantReady(readConfig()) }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  const config = readConfig();
  // Refused requests are logged by reason and shape only (see rejectionLog): no content, IP or header values.
  if (!isAllowedOrigin(req.headers.get("origin"), config.allowedOrigins, config.vercelHosts)) {
    console.warn(JSON.stringify({ event: "ask_rejected", reason: "forbidden", detail: "origin_not_allowed" }));
    return NextResponse.json({ error: "forbidden" }, { status: 403, headers: NO_STORE });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    console.warn(JSON.stringify({ event: "ask_rejected", reason: "invalid_body", detail: "not_json" }));
    return NextResponse.json({ error: "invalid_body" }, { status: 400, headers: NO_STORE });
  }
  const parsed = parseAskBody(body);
  if (!parsed.ok) {
    console.warn(JSON.stringify(rejectionLog(parsed.error, parsed.detail, body)));
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: NO_STORE });
  }
  const input = parsed.value;

  if (!assistantReady(config)) {
    const f = fallbackAnswer("disabled", input.lang, input.questionId);
    return NextResponse.json({ status: "fallback", ...f }, { headers: NO_STORE });
  }

  const deps = getServerDeps(config);
  const now = Date.now();
  const day = utcDay(now);
  const visitor = visitorId(clientIp(req.headers), config.ipHashSalt);
  try {
    const result = await ask(
      { llm: deps.llm, budget: deps.budget, limiter: deps.limiter, stats: deps.stats, now: Date.now },
      {
        input,
        model: config.model as ModelId,
        prices: config.prices!,
        effort: config.effort,
        system: SYSTEM_PROMPT,
        budgetKeys: siteBudgetKeys(config.redisPrefix, day),
        questionLimit: config.dailyQuestionLimit,
        capMicro: usdToMicro(config.dailySpendCapUsd),
        maxInputTokens: config.maxInputTokens,
        maxOutputTokens: config.maxOutputTokens,
        margin: config.reservationMargin,
        timeoutMs: config.requestTimeoutMs,
        keyTtlSec: 60 * 60 * 48,
        rateWindows: visitorWindows(config.redisPrefix, visitor, now, config.perVisitor5Min, config.perVisitorDay),
        statsKey: statsKey(config.redisPrefix, "site", day),
      },
    );
    console.log(JSON.stringify({
      event: "ask", status: result.status, reason: result.status === "fallback" ? result.reason : undefined,
      stop: result.meta.stopReason, latencyMs: result.meta.latencyMs, reservedMicro: result.meta.reservedMicro,
      actualMicro: result.meta.actualMicro, inTokens: result.meta.countedInputTokens, outTokens: result.meta.usage?.output_tokens,
      thinkingTokens: result.meta.usage?.thinking_tokens,
    }));
    if (result.status === "ok") return NextResponse.json({ status: "ok", answer: result.answer }, { headers: NO_STORE });
    const { answer, source, prepared, limit } = result;
    return NextResponse.json(
      {
        status: "fallback", answer, source, prepared, limited: !!limit,
        // Which limit applies and when it resets, so the page can say when to ask again. Reveals no configuration.
        ...(limit ? { limit: { kind: limit.kind, retryAt: new Date(limit.retryAtMs).toISOString() } } : {}),
      },
      { headers: NO_STORE },
    );
  } catch (e) {
    // Store or network failure before an answer: never expose details.
    console.error(JSON.stringify({ event: "ask_error", name: e instanceof Error ? e.name : "error" }));
    const f = fallbackAnswer("error", input.lang, input.questionId);
    return NextResponse.json({ status: "fallback", ...f }, { headers: NO_STORE });
  }
}
