import { describe, expect, test, vi } from "vitest";
import { ask, type AskArgs } from "@/lib/ai/assistant";
import type { LlmClient, LlmResult } from "@/lib/ai/anthropic";
import { MemoryBudgetStore, siteBudgetKeys } from "@/lib/store/budget";
import { MemoryLimiter, visitorWindows } from "@/lib/store/ratelimit";
import { MemoryStats } from "@/lib/store/stats";
import { MODELS } from "@/lib/ai/models";
import { reservationMicro, usdToMicro } from "@/lib/ai/cost";
import { suggestedQuestions } from "@/content";

const keys = siteBudgetKeys("t:", "2026-12-16");
const prices = MODELS["claude-sonnet-5-5"].prices;

function mockLlm(result: Partial<LlmResult> | Error, tokens: number | Error = 5000) {
  const create = vi.fn(async () => {
    if (result instanceof Error) throw result;
    return {
      text: "Magdalena has carried quota for about 9.5 years.",
      stopReason: "end_turn",
      usage: { input_tokens: 400, output_tokens: 120, cache_creation_input_tokens: 0, cache_read_input_tokens: 4600, thinking_tokens: 0 },
      ...result,
    } as LlmResult;
  });
  const countTokens = vi.fn(async () => {
    if (tokens instanceof Error) throw tokens;
    return tokens;
  });
  return { llm: { create, countTokens } as unknown as LlmClient, create, countTokens };
}

function args(over: Partial<AskArgs> = {}): AskArgs {
  return {
    input: { question: "Why return to Salesforce?", lang: "en", history: [], questionId: null },
    model: "claude-sonnet-5-5",
    prices,
    effort: "medium",
    system: "SYSTEM",
    budgetKeys: keys,
    questionLimit: 50,
    capMicro: usdToMicro(3),
    maxInputTokens: 10000,
    maxOutputTokens: 1500,
    margin: 1.05,
    timeoutMs: 30000,
    keyTtlSec: 172800,
    statsKey: "t:stats",
    ...over,
  };
}

describe("assistant request flow (mocked model and stores)", () => {
  test("complete answer is shown and the reservation is replaced by actual cost", async () => {
    const budget = new MemoryBudgetStore();
    const { llm, create } = mockLlm({});
    const r = await ask({ llm, budget, now: () => 0 }, args());
    expect(r.status).toBe("ok");
    expect(create).toHaveBeenCalledTimes(1);
    const snap = await budget.snapshot(keys, 0);
    expect(snap.reservedMicro).toBe(0);
    expect(snap.spentMicro).toBe(400 * 2 + 4600 * 0.1 + 120 * 10);
  });

  test("a truncated answer (max_tokens) is never shown; cost is still recorded", async () => {
    const budget = new MemoryBudgetStore();
    const { llm } = mockLlm({ stopReason: "max_tokens", text: "Magdalena has carried quota for about" });
    const r = await ask({ llm, budget, now: () => 0 }, args());
    expect(r.status).toBe("fallback");
    if (r.status === "fallback") expect(r.reason).toBe("max_tokens");
    expect((await budget.snapshot(keys, 0)).spentMicro).toBeGreaterThan(0);
  });

  test("context-window truncation and refusals fall back too, with no second call", async () => {
    for (const stop of ["model_context_window_exceeded", "refusal", "pause_turn"]) {
      const { llm, create } = mockLlm({ stopReason: stop });
      const r = await ask({ llm, budget: new MemoryBudgetStore(), now: () => 0 }, args());
      expect(r.status).toBe("fallback");
      expect(create).toHaveBeenCalledTimes(1);
    }
  });

  test("an error after sending keeps the FULL reservation as spent, and is not retried", async () => {
    const budget = new MemoryBudgetStore();
    const { llm, create } = mockLlm(new Error("timeout"), 5000);
    const r = await ask({ llm, budget, now: () => 0 }, args());
    expect(r.status).toBe("fallback");
    expect(create).toHaveBeenCalledTimes(1);
    expect((await budget.snapshot(keys, 0)).spentMicro).toBe(reservationMicro(5000, 1.05, 1500, prices));
  });

  test("when the budget is exhausted, nothing is sent to the model", async () => {
    const budget = new MemoryBudgetStore();
    const { llm, create } = mockLlm({});
    const r = await ask({ llm, budget, now: () => 0 }, args({ capMicro: 1000 }));
    expect(r.status).toBe("fallback");
    if (r.status === "fallback") expect(r.reason).toBe("spend_cap");
    expect(create).not.toHaveBeenCalled();
  });

  test("per-visitor limit is enforced before anything else", async () => {
    const limiter = new MemoryLimiter();
    const { llm, create } = mockLlm({});
    const deps = { llm, budget: new MemoryBudgetStore(), limiter, now: () => 0 };
    const w = visitorWindows("t:", "v", 0, 3, 10);
    for (let i = 0; i < 3; i++) await ask(deps, args({ rateWindows: w }));
    const r = await ask(deps, args({ rateWindows: w }));
    expect(r.status).toBe("fallback");
    if (r.status === "fallback") expect(r.reason).toBe("rate_limited");
    expect(create).toHaveBeenCalledTimes(3);
  });

  test("if token counting fails, a conservative estimate is used and the answer still works", async () => {
    const { llm } = mockLlm({}, new Error("count unavailable"));
    const r = await ask({ llm, budget: new MemoryBudgetStore(), now: () => 0 }, args());
    expect(r.status).toBe("ok");
    expect(r.meta.countMethod).toBe("estimate");
  });

  test("history is trimmed oldest-first to fit the input cap; too long falls back without a call", async () => {
    const history = [
      { role: "user" as const, content: "a" }, { role: "assistant" as const, content: "b" },
      { role: "user" as const, content: "c" }, { role: "assistant" as const, content: "d" },
    ];
    let n = 0;
    const llm = { countTokens: vi.fn(async () => (n++ === 0 ? 12000 : 9000)), create: mockLlm({}).llm.create } as unknown as LlmClient;
    const r = await ask({ llm, budget: new MemoryBudgetStore(), now: () => 0 }, args({ input: { question: "q?", lang: "en", history, questionId: null } }));
    expect(r.status).toBe("ok");
    expect(r.meta.historyTrimmedTurns).toBe(2);

    const { llm: big, create } = mockLlm({}, 20000);
    const r2 = await ask({ llm: big, budget: new MemoryBudgetStore(), now: () => 0 }, args());
    expect(r2.status).toBe("fallback");
    expect(create).not.toHaveBeenCalled();
  });

  test("suggested questions fall back to their prepared answer in the right language", async () => {
    const { llm } = mockLlm({ stopReason: "max_tokens" });
    const r = await ask({ llm, budget: new MemoryBudgetStore(), now: () => 0 }, args({ input: { question: "x?", lang: "pl", history: [], questionId: 2 } }));
    expect(r.status).toBe("fallback");
    if (r.status === "fallback") {
      expect(r.answer).toBe(suggestedQuestions[2].aPl);
      expect(r.prepared).toBe(true);
    }
  });

  test("monitoring records tokens, cost, stop reason and thinking tokens", async () => {
    const stats = new MemoryStats();
    const { llm } = mockLlm({});
    await ask({ llm, budget: new MemoryBudgetStore(), stats, now: () => 0 }, args());
    const s = stats.data.get("t:stats")!;
    expect(s.questions).toBe(1);
    expect(s.output_tokens).toBe(120);
    expect(s.stop_end_turn).toBe(1);
    expect(s.thinking_tokens ?? 0).toBe(0);
  });
});
