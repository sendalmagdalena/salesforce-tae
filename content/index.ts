/**
 * Approved portfolio content (prototype 0.4.1, approved 16 Dec 2026).
 * portfolio.json was extracted directly from the approved prototype, so wording cannot drift.
 * Change content only with Magdalena's approval.
 */
import data from "./portfolio.json";

export type Stage = { org: string; years: string; role: string; kind: string; text: string; added: string; value?: string };
export type RequirementRow = [requirement: string, classification: string, evidence: string, limit: string];
export type RequirementGroup = { g: string; rows: RequirementRow[] };
export type Capability = { name: string; tag: string; does: string; problem: string; outcomes: string; poland: string; transfers: string; learn: string };
export type SuggestedQuestion = { en: string; pl: string; aEn: string; aPl: string; src: string };

export const strip: { l: string; t: string }[] = data.strip;
export const stages: Stage[] = data.STAGES;
export const requirementGroups: RequirementGroup[] = data.GROUPS as RequirementGroup[];
export const segments: { n: string; name: string; pri: string; play: string; tier: string }[] = data.segments;
export const qualificationSteps: { n: string; t: string; d: string; tag: string }[] = data.qualSteps;
export const motions: { t: string; d: string }[] = data.motions;
export const meddpiccElements: [key: string, label: string, note: string][] = data.MED as [string, string, string][];
export const meddpiccActions: Record<string, string> = data.ACT;
export const capabilities: Record<string, Capability> = data.CAPS;
export const claudeforceRows: { a: string; b: string; c: string }[] = data.cfRows;
export const exploringQuestions: string[] = data.exploring;
export const learningItems: string[] = data.learning;
export const ninetyDayPlan: { days: string; t: string; items: string[] }[] = data.plan;
export const suggestedQuestions: SuggestedQuestion[] = data.QS;

export const DISCLAIMER =
  "FULL CIRCLE is an independent, Claude-powered portfolio project. It is not connected to any Salesforce organisation or data, is not powered by Agentforce, and is not an official Claudeforce or Salesforce implementation.";

export const AUTHORSHIP = [
  "This portfolio is an independent, AI-assisted project that I conceived, directed and developed collaboratively with AI tools. I defined its commercial objectives, information architecture, content requirements, interactive features and evaluation criteria. I reviewed the outputs, challenged assumptions, refined the experience and validated the professional evidence presented.",
  "AI coding tools supported the technical implementation. The project demonstrates my curiosity, ownership, learning agility and ability to translate a business objective into a practical AI-enabled experience.",
];

export const HERO_NARRATIVE =
  "Salesforce is where I learned how to open doors. The years that followed taught me how to turn those opportunities into long-term customer relationships, revenue growth and strategic business outcomes. Now, I am ready to bring that experience back to Salesforce in the agentic AI era.";

export const BEFORE_SALESFORCE =
  "Renewal and incremental sales at ServiceSource (2013–14); Team Mentor at CPL for a Google Maps operation, ranked in the top 10 of 450 operators (2012–13); post-market compliance at Welch Allyn (2010–12). MA in International Relations, University of Wrocław.";

/** Confirmed quota-carrying breakdown: years of experience, never quota attainment. */
export const QUOTA_SEGMENTS = [
  { label: "Direct AE, full cycle", where: "Dropbox, Jun 2017–Apr 2018", months: 11, tone: "blue" },
  { label: "Direct AE, velocity", where: "Zendesk, May 2018–Mar 2021", months: 35, tone: "blue" },
  { label: "Partner-led, quota-carrying", where: "Zendesk, Mar 2021–Sep 2024", months: 43, tone: "sky" },
  { label: "Direct AE, strategic and complex", where: "Zendesk, Oct 2024–now", months: 27, tone: "navy" },
] as const;
