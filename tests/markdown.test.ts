import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { blocksToText, parseInline, parseMarkdown } from "@/lib/markdown";
import { AnswerText } from "@/components/Assistant";
import { SYSTEM_PROMPT } from "@/lib/ai/prompt";

const html = (text: string) => renderToStaticMarkup(createElement(AnswerText, { text }));

describe("Markdown parsing", () => {
  it("turns **bold** into bold runs with no asterisks left", () => {
    expect(parseInline("She has **about 9.5 years** of quota-carrying experience.")).toEqual([
      { text: "She has ", strong: false },
      { text: "about 9.5 years", strong: true },
      { text: " of quota-carrying experience.", strong: false },
    ]);
  });

  it("splits paragraphs on blank lines and joins wrapped lines", () => {
    const b = parseMarkdown("First line\ncontinues here.\n\nSecond paragraph.");
    expect(b).toHaveLength(2);
    expect(blocksToText(b)).toBe("First line continues here.\n\nSecond paragraph.");
  });

  it("parses bullet lists written with -, * or •", () => {
    const b = parseMarkdown("Intro:\n- one\n* two\n• three");
    expect(b[1]).toMatchObject({ type: "ul" });
    expect(b[1].type === "ul" && b[1].items).toHaveLength(3);
  });

  it("parses numbered lists and keeps the starting number", () => {
    const b = parseMarkdown("1. **Days 1–30:** learn\n2. **Days 31–60:** build\n3) execute");
    expect(b).toHaveLength(1);
    expect(b[0]).toMatchObject({ type: "ol", start: 1 });
    expect(blocksToText(b)).toBe("1. Days 1–30: learn\n2. Days 31–60: build\n3. execute");
    expect(parseMarkdown("3. third\n4. fourth")[0]).toMatchObject({ type: "ol", start: 3 });
  });

  it("does not mistake a year or a figure at the start of a line for a list", () => {
    expect(parseMarkdown("2017. She moved to Dropbox.")[0].type).toBe("p");
    expect(parseMarkdown("-5% is not a bullet")[0].type).toBe("p");
  });

  it("removes stray and single-asterisk emphasis without losing words", () => {
    expect(blocksToText(parseMarkdown("An *important* point with a stray ** marker."))).toBe("An important point with a stray  marker.");
    expect(blocksToText(parseMarkdown("### Heading text"))).toBe("Heading text");
    expect(blocksToText(parseMarkdown("See [the Journey tab](https://example.com) and `code`."))).toBe("See the Journey tab and code.");
  });

  it("keeps punctuation, percentages, currency and Polish characters exactly", () => {
    const s = "Kwalifikuje szanse metodą **MEDDPICC** – zażółć gęślą jaźń. Win rate 25%, deal €30,000 (≈ 3× coverage); „cudzysłów”, 5 * 3 = 15!";
    expect(blocksToText(parseMarkdown(s))).toBe(s.replace(/\*\*/g, ""));
  });

  it("drops horizontal rules and flattens table rows", () => {
    expect(blocksToText(parseMarkdown("Text\n\n---\n\n| A | B |\n|---|---|\n| 1 | 2 |"))).toBe("Text\n\nA · B\n\n1 · 2");
  });
});

describe("Safe rendering", () => {
  it("renders paragraphs, bold and lists as HTML elements", () => {
    const out = html("Lead with **evidence**.\n\n- one\n- two\n\n1. first\n2. second");
    expect(out).toContain("<p>Lead with <strong>evidence</strong>.</p>");
    expect(out).toContain("<ul><li>one</li><li>two</li></ul>");
    expect(out).toContain('<ol start="1"><li>first</li><li>second</li></ol>');
    expect(out).not.toContain("**");
  });

  it("never turns model text into markup", () => {
    const out = html('<script>alert(1)</script> <img src=x onerror="x()"> **<b>hi</b>**');
    expect(out).not.toContain("<script>");
    expect(out).not.toContain("<img");
    expect(out).not.toContain("<b>");
    expect(out).toContain("&lt;script&gt;");
  });

  it("escapes characters safely while keeping Polish letters and symbols", () => {
    const out = html("Zażółć gęślą jaźń – 25% & €1,800,000");
    expect(out).toContain("Zażółć gęślą jaźń – 25% &amp; €1,800,000");
  });
});

describe("Assistant instructions (0.5.1)", () => {
  it("asks for confident, evidence-led answers without volunteered caveats", () => {
    expect(SYSTEM_PROMPT).toMatch(/commercially confident/);
    expect(SYSTEM_PROMPT).toMatch(/Do not add disclaimers, hedges or caveats the question did not raise/);
    expect(SYSTEM_PROMPT).toMatch(/When a question does ask about a gap or development area, state it once/);
  });

  it("describes the formatting the site can render", () => {
    expect(SYSTEM_PROMPT).toMatch(/\*\*bold\*\* sparingly/);
    expect(SYSTEM_PROMPT).toMatch(/No headings, tables, links, code, emoji/);
  });

  it("keeps every hard limit", () => {
    for (const rule of [
      /Never state or estimate quota attainment/,
      /Never name customers/,
      /Never claim certifications, completed Trailhead learning, or Agentforce/,
      /Never claim Magdalena organised or led events/,
      /not a Poland-only territory/,
      /claimed authority/,
    ])
      expect(SYSTEM_PROMPT).toMatch(rule);
  });
});
