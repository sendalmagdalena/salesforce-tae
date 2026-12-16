/**
 * Safe, minimal Markdown for assistant answers.
 *
 * Turns model text into plain data (paragraphs, bullet lists, numbered lists, bold runs) that React renders as text.
 * No HTML is ever produced or injected: anything that looks like markup stays visible as ordinary characters.
 * Only Markdown syntax is removed; punctuation, percentages, currency symbols and Polish letters are kept exactly.
 */

export type Inline = { text: string; strong: boolean };
export type Block =
  | { type: "p"; inlines: Inline[] }
  | { type: "ul"; items: Inline[][] }
  | { type: "ol"; start: number; items: Inline[][] };

const BULLET = /^\s{0,6}[-*•–]\s+(.*)$/;
const NUMBERED = /^\s{0,6}(\d{1,2})[.)]\s+(.*)$/;
const HEADING = /^\s{0,3}#{1,6}\s+(.*)$/;
const RULE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const TABLE_RULE = /^\s*\|?\s*:?-{3,}/;

/** Removes Markdown that has no place in a short answer, keeping the words. */
function tidy(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1") // images → alt text
    .replace(/\[([^\]]+)\]\((?:[^)(]|\([^)]*\))*\)/g, "$1") // links → link text
    .replace(/`([^`]+)`/g, "$1") // inline code → text
    .replace(/~~(.+?)~~/g, "$1"); // strikethrough → text
}

/** Splits a line into normal and bold runs. Single-asterisk or underscore emphasis is shown as normal text. */
export function parseInline(raw: string): Inline[] {
  const text = tidy(raw);
  const out: Inline[] = [];
  const push = (t: string, strong: boolean) => {
    if (!t) return;
    const last = out[out.length - 1];
    if (last && last.strong === strong) last.text += t;
    else out.push({ text: t, strong });
  };
  const bold = /\*\*(?=\S)([\s\S]*?\S)\*\*|__(?=\S)([\s\S]*?\S)__/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = bold.exec(text)) !== null) {
    push(stripEmphasis(text.slice(last, m.index)), false);
    push(stripEmphasis(m[1] ?? m[2]), true);
    last = bold.lastIndex;
  }
  push(stripEmphasis(text.slice(last)), false);
  return out;
}

/** Drops leftover emphasis markers (`*word*`, `_word_`, stray `**`) but keeps a lone `*` used as a symbol. */
function stripEmphasis(s: string): string {
  return s
    .replace(/\*\*/g, "")
    .replace(/(^|[\s(„"'])\*(?=\S)([^*\n]*?\S)\*(?=$|[\s.,;:!?)”"'])/g, "$1$2")
    .replace(/(^|[\s(„"'])_(?=\S)([^_\n]*?\S)_(?=$|[\s.,;:!?)”"'])/g, "$1$2");
}

export function parseMarkdown(md: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: Extract<Block, { type: "ul" | "ol" }> | null = null;

  const flushPara = () => {
    if (para.length) blocks.push({ type: "p", inlines: parseInline(para.join(" ")) });
    para = [];
  };

  for (const rawLine of md.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.trimEnd();
    if (!line.trim()) {
      flushPara();
      list = null;
      continue;
    }
    if (RULE.test(line) || TABLE_RULE.test(line)) {
      flushPara();
      list = null;
      continue;
    }
    const b = line.match(BULLET);
    const n = b ? null : line.match(NUMBERED);
    if (b || n) {
      flushPara();
      const type = b ? "ul" : "ol";
      if (!list || list.type !== type) {
        list = type === "ul" ? { type: "ul", items: [] } : { type: "ol", start: Number(n![1]), items: [] };
        blocks.push(list);
      }
      list.items.push(parseInline(b ? b[1] : n![2]));
      continue;
    }
    const h = line.match(HEADING);
    if (h) {
      flushPara();
      list = null;
      blocks.push({ type: "p", inlines: [{ text: stripEmphasis(tidy(h[1])).replace(/\*/g, ""), strong: true }] });
      continue;
    }
    if (list && /^\s{2,}\S/.test(rawLine)) {
      // continuation of the previous list item
      const items = list.items;
      items[items.length - 1] = [...items[items.length - 1], { text: " ", strong: false }, ...parseInline(line.trim())];
      continue;
    }
    list = null;
    // table rows become plain sentences
    para.push(line.startsWith("|") ? line.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()).filter(Boolean).join(" · ") : line.trim());
  }
  flushPara();
  return blocks;
}

/** Plain text of parsed blocks, used by tests and for accessible summaries. */
export function blocksToText(blocks: Block[]): string {
  const line = (xs: Inline[]) => xs.map((x) => x.text).join("");
  return blocks
    .map((b) => (b.type === "p" ? line(b.inlines) : b.items.map((i, k) => (b.type === "ol" ? `${b.start + k}. ` : "• ") + line(i)).join("\n")))
    .join("\n\n");
}
