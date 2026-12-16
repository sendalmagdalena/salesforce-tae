/** Origin checks, input validation and visitor hashing for the assistant API. */
import { createHash } from "node:crypto";

export const MAX_QUESTION_CHARS = 500;
export const MAX_HISTORY_TURNS = 8; // 4 exchanges
export const MAX_HISTORY_TURN_CHARS = 2000;

export type Turn = { role: "user" | "assistant"; content: string };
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

export function parseAskBody(body: unknown): { ok: true; value: AskInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "invalid_body" };
  const b = body as Record<string, unknown>;
  if (typeof b.question !== "string") return { ok: false, error: "invalid_question" };
  const question = clean(b.question);
  if (question.length < 2 || question.length > MAX_QUESTION_CHARS) return { ok: false, error: "invalid_question" };
  const lang = b.lang === "pl" ? "pl" : "en";
  const questionId = Number.isInteger(b.questionId) && (b.questionId as number) >= 0 && (b.questionId as number) < 20 ? (b.questionId as number) : null;
  const rawHistory = Array.isArray(b.history) ? b.history : [];
  if (rawHistory.length > MAX_HISTORY_TURNS) return { ok: false, error: "invalid_history" };
  const history: Turn[] = [];
  for (let i = 0; i < rawHistory.length; i++) {
    const t = rawHistory[i] as Record<string, unknown>;
    const expected = i % 2 === 0 ? "user" : "assistant";
    if (!t || t.role !== expected || typeof t.content !== "string") return { ok: false, error: "invalid_history" };
    const content = clean(t.content);
    if (!content || content.length > MAX_HISTORY_TURN_CHARS) return { ok: false, error: "invalid_history" };
    history.push({ role: expected, content });
  }
  if (history.length % 2 !== 0) return { ok: false, error: "invalid_history" };
  return { ok: true, value: { question, lang, history, questionId } };
}

/** First address in x-forwarded-for (set by Vercel), else x-real-ip. */
export function clientIp(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return headers.get("x-real-ip") || "unknown";
}

/** IP addresses are never stored; only a salted hash. */
export const visitorId = (ip: string, salt: string) => createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
