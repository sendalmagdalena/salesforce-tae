/**
 * Pre-written answers shown whenever a live answer is not available.
 * A suggested question always gets its prepared answer, including during any limit: it costs nothing and is not counted.
 */
import { suggestedQuestions } from "@/content";

export type FallbackReason =
  | "disabled" | "rate_limited" | "question_limit" | "spend_cap" | "too_long"
  | "error" | "max_tokens" | "model_context_window_exceeded" | "refusal" | "other_stop" | "empty";

const GENERIC = {
  en: "The live assistant can't answer this right now. The tabs on this page cover Magdalena's experience in detail, and the suggested questions have prepared answers.",
  pl: "Asystent nie może teraz odpowiedzieć na to pytanie. Zakładki na tej stronie szczegółowo opisują doświadczenie Magdaleny, a przykładowe pytania mają przygotowane odpowiedzi.",
};
const RATE = {
  en: "Live questions are paused for now. The suggested questions still have prepared answers, and the tabs on this page cover Magdalena's experience in detail.",
  pl: "Pytania na żywo są chwilowo wstrzymane. Proponowane pytania nadal mają przygotowane odpowiedzi, a zakładki na tej stronie szczegółowo opisują doświadczenie Magdaleny.",
};
const LIMIT_REASONS: FallbackReason[] = ["rate_limited", "question_limit", "spend_cap"];

export function fallbackAnswer(reason: FallbackReason, lang: "en" | "pl", questionId: number | null) {
  const q = questionId !== null ? suggestedQuestions[questionId] : undefined;
  if (q) {
    return { answer: lang === "pl" ? q.aPl : q.aEn, source: (lang === "pl" ? "Na podstawie: " : "Based on: ") + q.src, prepared: true };
  }
  return { answer: (LIMIT_REASONS.includes(reason) ? RATE : GENERIC)[lang], source: null, prepared: false };
}
