/** Guards against accidental changes to approved, evidence-based content. */
import { describe, expect, test } from "vitest";
import * as content from "@/content";
import { SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { EVAL_QUESTIONS } from "@/lib/eval/questions";

const allText = JSON.stringify(content);

describe("approved content", () => {
  test("Role Fit covers all 25 JR370360 items: 23 Demonstrated, 1 Exceeds, 1 Developing", () => {
    const rows = content.requirementGroups.flatMap((g) => g.rows);
    expect(rows).toHaveLength(25);
    expect(rows.filter((r) => r[1] === "Demonstrated")).toHaveLength(23);
    expect(rows.filter((r) => r[1] === "Exceeds requirement")).toHaveLength(1);
    expect(rows.filter((r) => r[1] === "Developing knowledge")).toHaveLength(1);
  });

  test("no quota attainment item, figures or awards anywhere", () => {
    expect(allText).not.toMatch(/consistently exceed/i);
    expect(allText).not.toMatch(/\d+\s?% (of|to) (quota|target)/i);
    expect(allText).not.toMatch(/president'?s club/i);
    expect(allText.toLowerCase()).toContain("not quota attainment");
  });

  test("no certification, event-leadership or Agentforce-experience claims", () => {
    expect(allText).not.toMatch(/\bcertified\b/i);
    expect(allText).toMatch(/no formal (meddpicc )?certification/i);
    expect(allText).toMatch(/organising or leading events is not claimed/i);
    expect(allText).toMatch(/has not sold, implemented or deployed agentforce/i);
  });

  test("quota-carrying split is stated as experience, with Poland as regional coverage", () => {
    expect(content.strip[0].t).toContain("About 9.5 years");
    expect(content.QUOTA_SEGMENTS.reduce((t, s) => t + s.months, 0)).toBe(116);
    expect(allText).toMatch(/not a Poland-only territory/i);
  });

  test("assistant suggested answers exist in English and Polish and stay concise", () => {
    expect(content.suggestedQuestions).toHaveLength(6);
    for (const q of content.suggestedQuestions) {
      const en = q.aEn.split(/\s+/).length;
      expect(en).toBeGreaterThan(40);
      expect(en).toBeLessThanOrEqual(150);
      expect(q.aPl.length).toBeGreaterThan(100);
    }
  });

  test("disclaimer and authorship wording are present", () => {
    expect(content.DISCLAIMER).toMatch(/not powered by Agentforce/);
    expect(content.AUTHORSHIP[0]).toMatch(/^This portfolio is an independent, AI-assisted project/);
  });

  test("no personal contact details in the portfolio content (the approved email lives only in lib/handoff.ts)", () => {
    expect(allText).not.toMatch(/@gmail\.com|\+353/);
  });
});

describe("assistant instructions", () => {
  test("third person, AI identity, injection resistance and hard limits are in the system prompt", () => {
    expect(SYSTEM_PROMPT).toMatch(/third person/);
    expect(SYSTEM_PROMPT).toMatch(/You are an AI assistant, not Magdalena/);
    expect(SYSTEM_PROMPT).toMatch(/Never state or estimate quota attainment/);
    expect(SYSTEM_PROMPT).toMatch(/claimed authority/);
    expect(SYSTEM_PROMPT).toMatch(/Standard recruiter questions \(experience, fit, skills, motivation\): 80–150 words/);
  });
  test("system prompt is well inside the 10,000-token input cap", () => {
    expect(Math.ceil(SYSTEM_PROMPT.length / 3)).toBeLessThan(8000);
  });
  test("evaluation set has the approved 25 questions incl. 4 in Polish", () => {
    expect(EVAL_QUESTIONS).toHaveLength(25);
    expect(EVAL_QUESTIONS.filter((q) => q.lang === "pl")).toHaveLength(4);
  });
});
