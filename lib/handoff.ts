/**
 * Human Handoff (release 0.5.4): topics, deterministic local topic matching and the conversation starter.
 *
 * Everything here runs in the visitor's browser. Nothing is sent, stored or shared: matching reads only the
 * questions the visitor asked in this page session, and the message contains topic lines, never the questions.
 */

export type Lang = "en" | "pl";

/** Magdalena's direct email, approved for public display (16 Dec 2026). Shown as text with a copy button; never a mailto link. */
export const CONTACT_EMAIL = "sendal.magdalena@gmail.com";

export type TopicId = "commercial" | "poland" | "ai" | "ninety" | "partners" | "career" | "method" | "other";
export type IntentId = "intro" | "opportunity" | "experience";

type Topic = { id: TopicId; en: string; pl: string; lineEn: string; linePl: string; keywords: string[] };

/**
 * Keyword stems, matched without accents and case. Stems of 3 letters or fewer must match a whole word
 * (so "ai" does not match "said"); longer stems match the start of a word.
 * Generic words that caused false matches in testing ("deal", "CEE", "market", "region") are deliberately left out.
 */
export const TOPICS: Topic[] = [
  { id: "commercial", en: "Commercial experience", pl: "Doświadczenie komercyjne",
    lineEn: "Your commercial experience in SaaS sales", linePl: "Pani doświadczeniu komercyjnym w sprzedaży SaaS",
    keywords: ["commercial", "quota", "revenue", "account executive", "dropbox", "zendesk", "net-new", "new logo", "new business", "sales experience", "track record", "komercyjn", "target", "przychod", "nowych klientow"] },
  { id: "poland", en: "Polish territory strategy", pl: "Strategia na polskim terytorium",
    lineEn: "Your approach to the Polish territory", linePl: "Pani podejściu do polskiego terytorium",
    keywords: ["poland", "polish", "territory", "patch", "polsk", "polska", "polsce", "terytor"] },
  { id: "ai", en: "AI and Agentforce", pl: "AI i Agentforce",
    lineEn: "Your experience selling AI-powered solutions and your perspective on Agentforce",
    linePl: "Pani doświadczeniu w sprzedaży rozwiązań AI i spojrzeniu na Agentforce",
    keywords: ["ai", "agentforce", "agentic", "artificial intelligence", "data 360", "claude", "llm", "sztuczn", "agent"] },
  { id: "ninety", en: "First 90 days", pl: "Pierwsze 90 dni",
    lineEn: "Your proposed first 90 days at Salesforce", linePl: "planie na pierwsze 90 dni w Salesforce",
    keywords: ["90 days", "first 90", "90-day", "onboarding", "ramp", "first three months", "90 dni", "pierwsze 90", "wdrozen"] },
  { id: "partners", en: "Partner ecosystem", pl: "Ekosystem partnerów",
    lineEn: "Your work with partner ecosystems", linePl: "Pani współpracy z ekosystemem partnerów",
    keywords: ["partner", "ecosystem", "alliance", "channel", "system integrator", "ekosystem"] },
  { id: "career", en: "Career journey", pl: "Ścieżka zawodowa",
    lineEn: "Your career journey and return to Salesforce", linePl: "Pani ścieżce zawodowej i powrocie do Salesforce",
    keywords: ["career", "journey", "return", "why salesforce", "background", "servicesource", "kariera", "karier", "sciezk", "powrot", "dlaczego"] },
  { id: "method", en: "Sales methodology and MEDDPICC", pl: "Metodyka sprzedaży i MEDDPICC",
    lineEn: "Your sales methodology and use of MEDDPICC", linePl: "metodyce sprzedaży i stosowaniu MEDDPICC",
    keywords: ["meddpicc", "methodology", "qualification", "qualify", "forecast", "sales process", "metodyk", "kwalifik", "prognoz", "proces sprzedazy"] },
  { id: "other", en: "Other topics", pl: "Inne tematy",
    lineEn: "A few other topics I'd like to raise when we speak", linePl: "kilku innych tematach",
    keywords: [] },
];

export const INTENTS: { id: IntentId; en: string; pl: string; openEn: string; openPl: string }[] = [
  { id: "intro", en: "Arrange an introductory conversation", pl: "Umówić rozmowę wstępną",
    openEn: "I've been exploring your FULL CIRCLE portfolio and would love to arrange an introductory conversation.",
    openPl: "Z zainteresowaniem zapoznaję się z Pani portfolio FULL CIRCLE i chętnie umówię krótką rozmowę wstępną." },
  { id: "opportunity", en: "Discuss the Salesforce opportunity", pl: "Porozmawiać o roli w Salesforce",
    openEn: "I've been exploring your FULL CIRCLE portfolio and would like to discuss the Salesforce opportunity with you.",
    openPl: "Z zainteresowaniem zapoznaję się z Pani portfolio FULL CIRCLE i chętnie porozmawiam o roli w Salesforce." },
  { id: "experience", en: "Explore my experience further", pl: "Poznać lepiej moje doświadczenie",
    openEn: "I've been exploring your FULL CIRCLE portfolio and would like to learn more about your experience.",
    openPl: "Z zainteresowaniem zapoznaję się z Pani portfolio FULL CIRCLE i chcę dowiedzieć się więcej o Pani doświadczeniu." },
];

export const MAX_SUGGESTED = 4;

function normalise(s: string): string {
  return s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Deterministic topic matching on the visitor's own questions (never the assistant's answers).
 * Returns at most MAX_SUGGESTED topic ids, in the order they were first mentioned. No network, no AI.
 */
export function matchTopics(questions: string[]): TopicId[] {
  const text = normalise(questions.join("\n"));
  const found: { id: TopicId; at: number }[] = [];
  for (const t of TOPICS) {
    let first = -1;
    for (const k of t.keywords) {
      const stem = escapeRe(normalise(k));
      const re = k.length <= 3 ? new RegExp(`\\b${stem}\\b`) : new RegExp(`(?:^|[^a-z0-9])${stem}`);
      const m = re.exec(text);
      if (m && (first < 0 || m.index < first)) first = m.index;
    }
    if (first >= 0) found.push({ id: t.id, at: first });
  }
  return found.sort((a, b) => a.at - b.at).slice(0, MAX_SUGGESTED).map((f) => f.id);
}

const MESSAGE = {
  en: { greet: "Hi Magdalena,", topics: "I'd be particularly interested in discussing:", close: "Looking forward to connecting." },
  // Gender-neutral wording: no past-tense verbs that would reveal the writer's gender.
  pl: { greet: "Dzień dobry, Pani Magdaleno,", topics: "Szczególnie chętnie porozmawiam o:", close: "Będzie mi miło porozmawiać." },
};

/** The editable conversation starter. Topics appear in the fixed topic order; only topic lines, never chat content. */
export function buildMessage(lang: Lang, intent: IntentId | null, topics: TopicId[]): string {
  const m = MESSAGE[lang];
  const opening = INTENTS.find((i) => i.id === intent);
  const lines = [m.greet, ""];
  if (opening) lines.push(lang === "pl" ? opening.openPl : opening.openEn);
  const chosen = TOPICS.filter((t) => topics.includes(t.id));
  if (chosen.length) {
    lines.push("", m.topics, "");
    for (const t of chosen) lines.push(`- ${lang === "pl" ? t.linePl : t.lineEn}`);
  }
  lines.push("", m.close);
  return lines.join("\n");
}
