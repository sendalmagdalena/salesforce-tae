/**
 * Conversation history sent with each question.
 *
 * Shared by the browser and the server (no server-only imports). The server rejects any request whose
 * history breaks these limits, so the browser builds history that always fits them: the last
 * MAX_HISTORY_TURNS turns, alternating user/assistant, each at most MAX_HISTORY_TURN_CHARS characters.
 * Long answers are shown in full on screen; only the copy sent back as context is shortened.
 */
export const MAX_QUESTION_CHARS = 500;
export const MAX_HISTORY_TURNS = 8; // 4 exchanges
export const MAX_HISTORY_TURN_CHARS = 2000;

export type Turn = { role: "user" | "assistant"; content: string };

const ELLIPSIS = "…";
// Same characters the server removes before checking length.
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Shortens text to at most `max` characters, at a word boundary where possible, never splitting a character. */
export function shortenForHistory(text: string, max = MAX_HISTORY_TURN_CHARS): string {
  const t = text.replace(CONTROL, "").trim();
  if (t.length <= max) return t;
  let cut = t.slice(0, max - ELLIPSIS.length);
  // never leave half of a surrogate pair (e.g. an emoji) at the end
  if (/[\uD800-\uDBFF]$/.test(cut)) cut = cut.slice(0, -1);
  const space = cut.search(/\s\S*$/);
  if (space > max * 0.6) cut = cut.slice(0, space);
  return cut.trimEnd() + ELLIPSIS;
}

/** Adds one completed exchange and returns the history to keep: always within the server's limits. */
export function appendExchange(history: Turn[], question: string, answer: string): Turn[] {
  const next: Turn[] = [
    ...history,
    { role: "user", content: shortenForHistory(question, MAX_QUESTION_CHARS) },
    { role: "assistant", content: shortenForHistory(answer) },
  ];
  return next.filter((t) => t.content.length > 0).length === next.length ? next.slice(-MAX_HISTORY_TURNS) : history;
}
