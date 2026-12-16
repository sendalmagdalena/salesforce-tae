import { describe, expect, test } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { CONTACT_EMAIL, MAX_SUGGESTED, TOPICS, buildMessage, matchTopics } from "@/lib/handoff";
import { HANDOFF_COPY } from "@/components/LetsConnect";
import { SYSTEM_PROMPT } from "@/lib/ai/prompt";
import { suggestedQuestions } from "@/content";

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)]));
const source = ["app", "components", "lib", "content"].flatMap(files).filter((f) => /\.(ts|tsx|json|css)$/.test(f));
const read = (f: string) => readFileSync(f, "utf8");

describe("context matching: deterministic, local, EN and PL", () => {
  test("sample conversations suggest exactly the topics discussed, in order of first mention", () => {
    expect(matchTopics(["How has she worked with partners across CEE?", "Does she use MEDDPICC to qualify deals?", "How would she approach the Polish territory?"]))
      .toEqual(["partners", "method", "poland"]);
    expect(matchTopics(["Jak współpracuje z partnerami w regionie CEE?", "Czy kwalifikuje szanse metodą MEDDPICC?", "Jak podeszłaby do polskiego terytorium?"]))
      .toEqual(["partners", "method", "poland"]);
  });

  test("the six suggested questions map to the expected topics in both languages", () => {
    const expected = [["career"], ["ai"], ["poland"], ["method"], [], []];
    suggestedQuestions.forEach((q, i) => {
      expect(matchTopics([q.en]), q.en).toEqual(expected[i]);
      expect(matchTopics([q.pl]), q.pl).toEqual(expected[i]);
    });
  });

  test("no false matches from generic words or short stems inside other words", () => {
    expect(matchTopics(["Does she qualify deals in other markets?"])).toEqual(["method"]);
    expect(matchTopics(["Who said that? Send an email maybe."])).toEqual([]);
    expect(matchTopics(["Is she available next week?"])).toEqual([]);
    expect(matchTopics(["Tell me about AI."])).toEqual(["ai"]);
  });

  test("accents and letter case do not matter; Polish typed without diacritics still matches", () => {
    expect(matchTopics(["Jak wyglada jej sciezka kariery?"])).toEqual(["career"]);
    expect(matchTopics(["PIERWSZE 90 DNI"])).toEqual(["ninety"]);
    expect(matchTopics(["Ścieżka zawodowa"])).toEqual(["career"]);
  });

  test(`at most ${MAX_SUGGESTED} suggestions, and the same questions always give the same result`, () => {
    const qs = ["career", "quota", "Agentforce", "first 90 days", "partners", "MEDDPICC", "Poland"];
    const r = matchTopics(qs);
    expect(r).toHaveLength(MAX_SUGGESTED);
    expect(matchTopics(qs)).toEqual(r);
    expect(matchTopics([])).toEqual([]);
  });

  test("'Other topics' is never suggested automatically", () => {
    expect(TOPICS.find((t) => t.id === "other")!.keywords).toEqual([]);
  });
});

describe("conversation starter", () => {
  test("English, with intent and topics in the fixed topic order", () => {
    expect(buildMessage("en", "intro", ["method", "poland"])).toBe(
      "Hi Magdalena,\n\nI've been exploring your FULL CIRCLE portfolio and would love to arrange an introductory conversation.\n\n" +
        "I'd be particularly interested in discussing:\n\n- Your approach to the Polish territory\n- Your sales methodology and use of MEDDPICC\n\nLooking forward to connecting.",
    );
  });

  test("Polish, professional and gender-neutral", () => {
    const m = buildMessage("pl", "opportunity", ["poland", "ninety"]);
    expect(m).toBe(
      "Dzień dobry, Pani Magdaleno,\n\nZ zainteresowaniem zapoznaję się z Pani portfolio FULL CIRCLE i chętnie porozmawiam o roli w Salesforce.\n\n" +
        "Szczególnie chętnie porozmawiam o:\n\n- Pani podejściu do polskiego terytorium\n- planie na pierwsze 90 dni w Salesforce\n\nBędzie mi miło porozmawiać.",
    );
    for (const intent of ["intro", "opportunity", "experience"] as const) {
      const all = buildMessage("pl", intent, TOPICS.map((t) => t.id));
      expect(all).not.toMatch(/\p{L}+(łem|łam|łbym|łabym)\b/u); // no past-tense or conditional verbs that reveal gender
    }
  });

  test("topics are optional: no topic list without topics", () => {
    const m = buildMessage("en", "experience", []);
    expect(m).not.toContain("particularly interested");
    expect(m).toContain("learn more about your experience");
  });

  test("the message contains topic lines only, never the visitor's questions", () => {
    const question = "How would she approach the Polish territory with my company, Acme Sp. z o.o.?";
    const topics = matchTopics([question]);
    const m = buildMessage("en", "intro", topics);
    expect(m).not.toContain("Acme");
    expect(m).not.toContain(question);
  });
});

describe("contact and privacy", () => {
  test("the approved email is defined once, in lib/handoff.ts, and is not in the assistant's instructions", () => {
    expect(CONTACT_EMAIL).toBe("sendal.magdalena@gmail.com");
    const withEmail = source.filter((f) => read(f).includes(CONTACT_EMAIL));
    expect(withEmail).toEqual([join("lib", "handoff.ts")]);
    expect(SYSTEM_PROMPT).not.toContain("@");
    expect(SYSTEM_PROMPT).toMatch(/point to the Let's Connect section \(08\)/);
  });

  test("no mailto links, no phone number, no LinkedIn link anywhere in the site's code", () => {
    for (const f of source) {
      const s = read(f);
      expect(s, f).not.toMatch(/mailto:/i);
      expect(s, f).not.toMatch(/\+353|\+48\s?\d/);
      expect(s, f).not.toMatch(/linkedin\.com/i);
    }
  });

  test("the handoff makes no network calls and stores nothing", () => {
    for (const f of ["lib/handoff.ts", "components/LetsConnect.tsx", "components/Session.tsx"]) {
      const s = read(f);
      expect(s, f).not.toMatch(/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie/);
    }
  });

  test("English and Polish labels as approved", () => {
    expect(HANDOFF_COPY.en.nav).toBe("Let's Connect");
    expect(HANDOFF_COPY.pl.nav).toBe("Porozmawiajmy");
    expect(HANDOFF_COPY.en.headline).toBe("Let's make it personal.");
    expect(HANDOFF_COPY.pl.headline).toBe("Przejdźmy do osobistej rozmowy.");
    expect(HANDOFF_COPY.en.supporting).toBe("From AI-powered discovery to human connection.");
    expect(Object.keys(HANDOFF_COPY.pl).sort()).toEqual(Object.keys(HANDOFF_COPY.en).sort());
  });

  test("the contact card shows only the name and email: no role subtitle", () => {
    const s = read("components/LetsConnect.tsx");
    expect(s).not.toMatch(/Territory Account Executive – Poland, candidate/);
  });
});
