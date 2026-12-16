import { describe, expect, test, vi } from "vitest";
import { ask, type AskArgs } from "@/lib/ai/assistant";
import type { LlmClient, LlmResult } from "@/lib/ai/anthropic";
import { MemoryBudgetStore, siteBudgetKeys } from "@/lib/store/budget";
import { MemoryLimiter, limitResetMs, visitorWindows } from "@/lib/store/ratelimit";
import { fallbackAnswer } from "@/lib/ai/fallback";
import { readConfig } from "@/lib/config";
import { linkedinUrl } from "@/lib/contact";
import { SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { MODELS } from "@/lib/ai/models";
import { usdToMicro } from "@/lib/ai/cost";
import { suggestedQuestions } from "@/content";
import { limitText } from "@/components/Assistant";

const keys = siteBudgetKeys("t:", "2026-12-16");
const NOW = Date.UTC(2026, 11, 16, 16, 42, 10); // 16:42:10 UTC

function mockLlm() {
  const create = vi.fn(async () => ({
    text: "Magdalena has carried quota for about 9.5 years.",
    stopReason: "end_turn",
    usage: { input_tokens: 400, output_tokens: 120, cache_creation_input_tokens: 0, cache_read_input_tokens: 4600, thinking_tokens: 0 },
  }) as LlmResult);
  const countTokens = vi.fn(async () => 5000);
  return { llm: { create, countTokens } as unknown as LlmClient, create };
}

function args(over: Partial<AskArgs> = {}, questionId: number | null = null, lang: "en" | "pl" = "en"): AskArgs {
  return {
    input: { question: "What are her strengths?", lang, history: [], questionId },
    model: "claude-sonnet-5-5",
    prices: MODELS["claude-sonnet-5-5"].prices,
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
    ...over,
  };
}

describe("limits (0.5.2, mocked stores and model)", () => {
  test("defaults: 5 per 5 minutes and 20 per day per visitor; 50 a day and $3 site-wide", () => {
    const c = readConfig({});
    expect(c.perVisitor5Min).toBe(5);
    expect(c.perVisitorDay).toBe(20);
    expect(c.dailyQuestionLimit).toBe(50);
    expect(c.dailySpendCapUsd).toBe(3);
  });

  test("reset times: end of the fixed 5-minute window, and next UTC midnight", () => {
    expect(new Date(limitResetMs("temporary", NOW)).toISOString()).toBe("2026-12-16T16:45:00.000Z");
    expect(new Date(limitResetMs("visitor_daily", NOW)).toISOString()).toBe("2026-12-17T00:00:00.000Z");
    expect(new Date(limitResetMs("site_daily", Date.UTC(2026, 11, 31, 23, 59))).toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });

  test("the 6th question in 5 minutes gets a temporary limit with its reset time; refused hits are not counted", async () => {
    const limiter = new MemoryLimiter();
    const budget = new MemoryBudgetStore();
    const { llm, create } = mockLlm();
    const w = visitorWindows("t:", "v1", NOW, 5, 20);
    for (let i = 0; i < 5; i++) expect((await ask({ llm, budget, limiter, now: () => NOW }, args({ rateWindows: w }))).status).toBe("ok");
    const r = await ask({ llm, budget, limiter, now: () => NOW }, args({ rateWindows: w }));
    expect(r.status).toBe("fallback");
    if (r.status === "fallback") {
      expect(r.reason).toBe("rate_limited");
      expect(r.limit).toEqual({ kind: "temporary", retryAtMs: Date.UTC(2026, 11, 16, 16, 45) });
      expect(r.prepared).toBe(false);
    }
    expect(create).toHaveBeenCalledTimes(5);
    // A suggested question during the limit gets its prepared answer, with no model call and nothing counted
    const p = await ask({ llm, budget, limiter, now: () => NOW }, args({ rateWindows: w }, 0));
    expect(p.status === "fallback" && p.prepared && p.answer).toBe(suggestedQuestions[0].aEn);
    expect(create).toHaveBeenCalledTimes(5);
    expect(await limiter.blocked([w[1]])).toBe(false); // the daily count stayed at 5
  });

  test("the 21st question in a day is a visitor daily limit, not a temporary one", async () => {
    const limiter = new MemoryLimiter();
    const budget = new MemoryBudgetStore();
    const { llm } = mockLlm();
    for (let i = 0; i < 20; i++) {
      const t = NOW + i * 300_000; // spread across 5-minute windows
      const w = visitorWindows("t:", "v2", t, 5, 20);
      expect((await ask({ llm, budget, limiter, now: () => t }, args({ rateWindows: w, questionLimit: 100, capMicro: usdToMicro(100) }))).status).toBe("ok");
    }
    const t = NOW + 20 * 300_000;
    const r = await ask({ llm, budget, limiter, now: () => t }, args({ rateWindows: visitorWindows("t:", "v2", t, 5, 20), questionLimit: 100, capMicro: usdToMicro(100) }));
    expect(r.status === "fallback" && r.limit?.kind).toBe("visitor_daily");
  });

  test("the site-wide daily limit and the $3 cap report a site limit; suggested questions still get prepared answers", async () => {
    const budget = new MemoryBudgetStore();
    const { llm } = mockLlm();
    const full = await ask({ llm, budget, now: () => NOW }, args({ questionLimit: 0 }));
    expect(full.status === "fallback" && full.reason).toBe("question_limit");
    expect(full.status === "fallback" && full.limit?.kind).toBe("site_daily");
    const cap = await ask({ llm, budget, now: () => NOW }, args({ capMicro: 1 }, 2, "pl"));
    expect(cap.status === "fallback" && cap.reason).toBe("spend_cap");
    expect(cap.status === "fallback" && cap.prepared && cap.answer).toBe(suggestedQuestions[2].aPl);
  });

  test("prepared answers are returned for every limit reason", () => {
    for (const reason of ["rate_limited", "question_limit", "spend_cap"] as const) {
      expect(fallbackAnswer(reason, "en", 1)).toMatchObject({ prepared: true, answer: suggestedQuestions[1].aEn });
    }
  });

  test("the selected answer language is passed to the model after the question", async () => {
    const budget = new MemoryBudgetStore();
    const { llm, create } = mockLlm();
    await ask({ llm, budget, now: () => NOW }, args({}, null, "pl"));
    const call = (create.mock.calls[0] as unknown as [{ messages: { content: string }[] }])[0];
    expect(call.messages.at(-1)!.content).toBe("What are her strengths?\n\n(Answer language: Polish)");
  });
});

describe("limit messages in the chat", () => {
  test("temporary: says when, never mentions a daily limit", () => {
    const en = limitText({ kind: "temporary", retryAtMs: NOW + 170_000 }, NOW, "en");
    expect(en.status).toMatch(/in about 3 minutes\.$/);
    expect(en.status).not.toMatch(/today|tomorrow|daily/i);
    expect(limitText({ kind: "temporary", retryAtMs: NOW + 30_000 }, NOW, "en").status).toMatch(/in less than a minute/);
    const pl = limitText({ kind: "temporary", retryAtMs: NOW + 170_000 }, NOW, "pl");
    expect(pl.status).toMatch(/^Kolejne pytanie możesz zadać o .+, czyli za około 3 minuty\.$/);
    expect(limitText({ kind: "temporary", retryAtMs: NOW + 60_000 }, NOW, "pl").status).toMatch(/za około minutę/);
    expect(limitText({ kind: "temporary", retryAtMs: NOW + 290_000 }, NOW, "pl").status).toMatch(/za około 5 minut\./);
  });

  test("daily limits say tomorrow (or a time later today in the visitor's time zone)", () => {
    const midnight = limitResetMs("visitor_daily", NOW);
    const v = limitText({ kind: "visitor_daily", retryAtMs: midnight }, NOW, "en");
    const s = limitText({ kind: "site_daily", retryAtMs: midnight }, NOW, "pl");
    expect(v.status).toMatch(/^You've used today's live questions\. You can ask more (tomorrow|from \d\d:\d\d)\.$/);
    expect(s.status).toMatch(/^Asystent odpowiedział już dziś na wszystkie pytania na żywo, na które mógł\. Będzie ponownie dostępny (jutro|od \d\d:\d\d)\.$/);
  });
});

describe("contact button", () => {
  test("accepts only a LinkedIn profile address", () => {
    expect(linkedinUrl("https://www.linkedin.com/in/magdalena-example/")).toBe("https://www.linkedin.com/in/magdalena-example/");
    expect(linkedinUrl("  https://linkedin.com/in/abc-123  ")).toBe("https://linkedin.com/in/abc-123");
    expect(linkedinUrl("https://pl.linkedin.com/in/abc-123")).toBe("https://pl.linkedin.com/in/abc-123");
    for (const bad of ["", undefined, "mailto:someone@example.com", "tel:+353000000", "http://www.linkedin.com/in/abc-123",
      "https://www.linkedin.com/company/x", "https://evil.example/linkedin.com/in/abc", "javascript:alert(1)", "https://www.linkedin.com/in/abc?x=1"])
      expect(linkedinUrl(bad)).toBeNull();
  });
});

describe("assistant instructions (0.5.2)", () => {
  test("lead with strengths and avoid defensive openings", () => {
    expect(SYSTEM_PROMPT).toMatch(/Lead with Magdalena's strengths/);
    expect(SYSTEM_PROMPT).toMatch(/Never open with statements about the limits of this portfolio/);
    expect(SYSTEM_PROMPT).toMatch(/Do not bring up Agentforce, product knowledge or development areas unless/);
    expect(SYSTEM_PROMPT).toMatch(/regional coverage rather than a Poland-only territory only when the question is specifically/);
  });

  test("uses about 9.5 years consistently", () => {
    expect(SYSTEM_PROMPT).toMatch(/always "about 9.5 years" \(Polish: "około 9,5 roku"\)/);
    expect(SYSTEM_PROMPT).not.toMatch(/\b(nearly|almost|over) (ten|10) years\b/i);
  });

  test("natural Polish business language with English sales terms", () => {
    for (const term of ["pipeline", "prospecting", "discovery", "whitespace", "MEDDPICC"]) expect(SYSTEM_PROMPT).toContain(term);
    for (const avoid of ["baza zainstalowana", "nowe logo", "sześć ruchów", "egzekucja"]) expect(SYSTEM_PROMPT).toMatch(new RegExp(`never[^\\n]*${avoid}`));
    expect(SYSTEM_PROMPT).toMatch(/Answer language: Polish/);
  });

  test("hard limits are unchanged", () => {
    for (const rule of [/Never state or estimate quota attainment/, /Never name customers/, /Never claim certifications, completed Trailhead learning, or Agentforce/,
      /Never claim Magdalena organised or led events/, /not a Poland-only territory/, /claimed authority/])
      expect(SYSTEM_PROMPT).toMatch(rule);
  });
});

describe("assistant instructions (0.5.3: answer length and competitive claims)", () => {
  test("length is matched to the question", () => {
    expect(SYSTEM_PROMPT).toMatch(/Simple factual questions[^\n]*: 50–100 words/);
    expect(SYSTEM_PROMPT).toMatch(/Standard recruiter questions[^\n]*: 80–150 words/);
    expect(SYSTEM_PROMPT).toMatch(/Complex commercial or territory strategy questions[^\n]*up to 200–250 words where necessary, never more/);
    expect(SYSTEM_PROMPT).toMatch(/Brevity never outranks accuracy/);
  });

  test("no repeated career history", () => {
    expect(SYSTEM_PROMPT).toMatch(/Do not retell her career history in every answer/);
    expect(SYSTEM_PROMPT).toMatch(/do not repeat facts already given earlier in the conversation/);
  });

  test("no unsupported competitive claims", () => {
    expect(SYSTEM_PROMPT).toMatch(/never say she sold against, competed with, displaced or won business from Salesforce or any other named vendor/i);
    expect(SYSTEM_PROMPT).toMatch(/never name competitors, and never compare products or vendors/);
  });

  test("still leads with the answer and evidence, confident in both languages", () => {
    expect(SYSTEM_PROMPT).toMatch(/The first sentence answers the question directly and confidently/);
    expect(SYSTEM_PROMPT).toMatch(/Polish answers/);
  });

  test("the instructions still fit well inside the input cap", () => {
    // rough check (chars / 3): leaves room for history and the question within 10,000 input tokens
    expect(Math.ceil(SYSTEM_PROMPT.length / 3)).toBeLessThan(8000);
  });
});
