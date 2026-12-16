import { describe, expect, test } from "vitest";
import { appendExchange, shortenForHistory, MAX_HISTORY_TURN_CHARS, MAX_HISTORY_TURNS, type Turn } from "@/lib/history";
import { parseAskBody, rejectionLog } from "@/lib/security/request";

// ~781 output tokens of English prose (the live case) is roughly 3,000–3,500 characters.
const SENTENCE_EN = "Magdalena brings **about 9.5 years of quota-carrying SaaS experience**, with Poland in her CEE patch in every role since 2014. ";
const SENTENCE_PL = "Magdalena ma **około 9,5 roku doświadczenia** w sprzedaży SaaS – zażółć gęślą jaźń, pipeline, discovery i MEDDPICC. ";
const LIVE_CASE = SENTENCE_EN.repeat(26); // 3,198 characters
const MAX_OUTPUT_EN = SENTENCE_EN.repeat(60); // ~7,400 characters: about the longest answer 1,500 output tokens allow
const MAX_OUTPUT_PL = SENTENCE_PL.repeat(60);

const body = (question: string, history: Turn[]) => ({ question, lang: "en", questionId: null, history });

describe("root cause (release 0.5.2 live issue)", () => {
  test("the server refuses a follow-up whose history holds an answer over 2,000 characters", () => {
    const history: Turn[] = [{ role: "user", content: "What are her strengths?" }, { role: "assistant", content: LIVE_CASE }];
    const r = parseAskBody(body("And partners?", history));
    expect(r).toMatchObject({ ok: false, error: "invalid_history", detail: "history_turn_too_long" });
    // exactly at the limit is accepted, one character over is refused
    expect(parseAskBody(body("Next", [{ role: "user", content: "Q" }, { role: "assistant", content: "x".repeat(2000) }])).ok).toBe(true);
    expect(parseAskBody(body("Next", [{ role: "user", content: "Q" }, { role: "assistant", content: "x".repeat(2001) }])).ok).toBe(false);
  });

  test("fixed: the same conversation built by the chat is accepted", () => {
    const history = appendExchange([], "What are her strengths?", LIVE_CASE);
    expect(parseAskBody(body("And partners?", history)).ok).toBe(true);
  });
});

describe("history sent with each question", () => {
  test("long answers are shortened to the server limit at a word boundary", () => {
    const s = shortenForHistory(LIVE_CASE);
    expect(s.length).toBeLessThanOrEqual(MAX_HISTORY_TURN_CHARS);
    expect(s.endsWith("…")).toBe(true);
    expect(s.at(-2)).not.toBe(" ");
    expect(LIVE_CASE.startsWith(s.slice(0, -1))).toBe(true); // a prefix of the original: nothing rewritten
  });

  test("short answers are kept exactly, including Polish letters and symbols", () => {
    const t = "Zażółć gęślą jaźń – 25%, €1,800,000, „cudzysłów”.";
    expect(shortenForHistory(t)).toBe(t);
    expect(shortenForHistory(SENTENCE_PL.repeat(30))).toMatch(/^Magdalena ma \*\*około 9,5 roku/);
  });

  test("never splits a character in two", () => {
    const t = "a".repeat(1998) + "😀" + "b".repeat(50);
    const s = shortenForHistory(t);
    expect(s.length).toBeLessThanOrEqual(MAX_HISTORY_TURN_CHARS);
    expect(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(s)).toBe(false);
  });

  test("control characters are removed the same way the server removes them", () => {
    const s = shortenForHistory("x\u0007".repeat(1500));
    expect(s.length).toBeLessThanOrEqual(MAX_HISTORY_TURN_CHARS);
    expect(s).not.toContain("\u0007");
  });

  test("a long conversation with maximum-length answers stays valid on every request (EN and PL)", () => {
    for (const answer of [MAX_OUTPUT_EN, MAX_OUTPUT_PL, LIVE_CASE, "Short answer."]) {
      let history: Turn[] = [];
      for (let i = 0; i < 15; i++) {
        const question = `Question ${i + 1}: ` + "Tell me more about her partner-led sales. ".repeat(11).slice(0, 480);
        const r = parseAskBody(body(question, history));
        expect(r.ok, `request ${i + 1} refused: ${r.ok ? "" : r.detail}`).toBe(true);
        history = appendExchange(history, question, answer);
        expect(history.length).toBeLessThanOrEqual(MAX_HISTORY_TURNS);
        history.forEach((t, k) => expect(t.role).toBe(k % 2 === 0 ? "user" : "assistant"));
      }
      // the most recent exchange is the one kept last
      expect(history.at(-2)!.content.startsWith("Question 15:")).toBe(true);
    }
  });

  test("history size stays bounded (8 turns of at most 500 and 2,000 characters)", () => {
    let history: Turn[] = [];
    for (let i = 0; i < 10; i++) history = appendExchange(history, "Q".repeat(500), MAX_OUTPUT_PL);
    const chars = history.reduce((n, t) => n + t.content.length, 0);
    expect(chars).toBeLessThanOrEqual(4 * (500 + 2000));
  });
});

describe("refused requests are logged safely", () => {
  test("the log line has the reason and shape only, never content", () => {
    const secretQ = "My name is Jan Kowalski, jan@example.com, +48 600 000 000";
    const b = { question: secretQ, lang: "en", history: [{ role: "user", content: "private question" }, { role: "assistant", content: LIVE_CASE }] };
    const r = parseAskBody(b);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    const line = JSON.stringify(rejectionLog(r.error, r.detail, b));
    expect(JSON.parse(line)).toEqual({
      event: "ask_rejected", reason: "invalid_history", detail: "history_turn_too_long",
      questionChars: secretQ.length, historyTurns: 2, longestTurnChars: LIVE_CASE.length, turnsOverLimit: 1,
    });
    for (const leak of ["Jan", "Kowalski", "example.com", "600", "private", "Magdalena"]) expect(line).not.toContain(leak);
  });

  test("every refusal has a specific reason", () => {
    const cases: [unknown, string][] = [
      [null, "not_object"],
      [{ question: 5 }, "question_not_text"],
      [{ question: "a" }, "question_too_short"],
      [{ question: "a".repeat(501) }, "question_too_long"],
      [{ question: "ok?", history: Array(10).fill({ role: "user", content: "x" }) }, "history_too_many_turns"],
      [{ question: "ok?", history: [{ role: "assistant", content: "x" }] }, "history_wrong_order"],
      [{ question: "ok?", history: [{ role: "user", content: 1 }] }, "history_turn_not_text"],
      [{ question: "ok?", history: [{ role: "user", content: "  " }] }, "history_turn_empty"],
      [{ question: "ok?", history: [{ role: "user", content: "x" }] }, "history_unpaired"],
    ];
    for (const [b, detail] of cases) expect(parseAskBody(b)).toMatchObject({ ok: false, detail });
  });

  test("an odd or malformed body still produces a safe log line", () => {
    expect(rejectionLog("invalid_body", "not_object", null)).toMatchObject({ questionChars: -1, historyTurns: 0, longestTurnChars: 0 });
  });
});
