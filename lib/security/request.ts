/** Origin checks, input validation and visitor hashing for the assistant API. */
import { createHash } from "node:crypto";

import { MAX_HISTORY_TURN_CHARS, MAX_HISTORY_TURNS, MAX_QUESTION_CHARS, type Turn } from "../history";

export { MAX_HISTORY_TURN_CHARS, MAX_HISTORY_TURNS, MAX_QUESTION_CHARS };
export type { Turn };
export type AskInput = { question: string; lang: "en" | "pl"; history: Turn[]; questionId: number | null };

/**
 * Same-site only. The deployment's own Vercel URLs are allowed automatically, plus any custom
 * domain listed in ALLOWED_ORIGINS. Requests with no Origin header (non-browser clients) are refused.
 */
export function isAllowedOrigin(origin: string | null, allowedOrigins: string[], vercelHosts: string[]): boolean {
  if (!origin) return false;
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (allowedOrigins.includes(url.origin)) return true;
  return url.protocol === "https:" && vercelHosts.includes(url.host);
}

/** Strips control characters except newlines and tabs. */
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();

export type RejectDetail =
  | "not_object" | "question_not_text" | "question_too_short" | "question_too_long"
  | "history_too_many_turns" | "history_wrong_order" | "history_turn_not_text" | "history_turn_empty"
  | "history_turn_too_long" | "history_unpaired";

export type ParseResult = { ok: true; value: AskInput } | { ok: false; error: string; detail: RejectDetail };

export function parseAskBody(body: unknown): ParseResult {
  const fail = (error: string, detail: RejectDetail): ParseResult => ({ ok: false, error, detail });
  if (!body || typeof body !== "object") return fail("invalid_body", "not_object");
  const b = body as Record<string, unknown>;
  if (typeof b.question !== "string") return fail("invalid_question", "question_not_text");
  const question = clean(b.question);
  if (question.length < 2) return fail("invalid_question", "question_too_short");
  if (question.length > MAX_QUESTION_CHARS) return fail("invalid_question", "question_too_long");
  const lang = b.lang === "pl" ? "pl" : "en";
  const questionId = Number.isInteger(b.questionId) && (b.questionId as number) >= 0 && (b.questionId as number) < 20 ? (b.questionId as number) : null;
  const rawHistory = Array.isArray(b.history) ? b.history : [];
  if (rawHistory.length > MAX_HISTORY_TURNS) return fail("invalid_history", "history_too_many_turns");
  const history: Turn[] = [];
  for (let i = 0; i < rawHistory.length; i++) {
    const t = rawHistory[i] as Record<string, unknown>;
    const expected = i % 2 === 0 ? "user" : "assistant";
    if (!t || t.role !== expected) return fail("invalid_history", "history_wrong_order");
    if (typeof t.content !== "string") return fail("invalid_history", "history_turn_not_text");
    const content = clean(t.content);
    if (!content) return fail("invalid_history", "history_turn_empty");
    if (content.length > MAX_HISTORY_TURN_CHARS) return fail("invalid_history", "history_turn_too_long");
    history.push({ role: expected, content });
  }
  if (history.length % 2 !== 0) return fail("invalid_history", "history_unpaired");
  return { ok: true, value: { question, lang, history, questionId } };
}

/**
 * A log line for a refused request: the reason and the request's shape (counts and lengths) only.
 * Never the question, the history, the IP address or any header value.
 */
export function rejectionLog(reason: string, detail: string, body: unknown): Record<string, string | number> {
  const b = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const hist = Array.isArray(b.history) ? b.history : [];
  const lengths = hist.map((t) => (t && typeof (t as Record<string, unknown>).content === "string" ? ((t as Record<string, unknown>).content as string).length : 0));
  return {
    event: "ask_rejected",
    reason,
    detail,
    questionChars: typeof b.question === "string" ? b.question.length : -1,
    historyTurns: hist.length,
    longestTurnChars: lengths.length ? Math.max(...lengths) : 0,
    turnsOverLimit: lengths.filter((n) => n > MAX_HISTORY_TURN_CHARS).length,
  };
}

/** First address in x-forwarded-for (set by Vercel), else x-real-ip. */
export function clientIp(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return headers.get("x-real-ip") || "unknown";
}

/** IP addresses are never stored; only a salted hash. */
export const visitorId = (ip: string, salt: string) => createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
