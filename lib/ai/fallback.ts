/** Pre-written answers shown whenever a live answer is not available. */
import { suggestedQuestions } from "@/content";

export type FallbackReason =
  | "disabled" | "rate_limited" | "question_limit" | "spend_cap" | "too_long"
  | "error" | "max_tokens" | "model_context_window_exceeded" | "refusal" | "other_stop" | "empty";

const GENERIC = {
  en: "The live assistant can't answer this right now. The tabs on this page cover Magdalena's experience in detail, and the suggested questions have prepared answers.",
  pl: "Asystent nie może teraz odpowiedzieć na to pytanie. Zakładki na tej stronie szczegółowo opisują doświadczenie Magdaleny, a przykładowe pytania mają przygotowane odpowiedzi.",
};
const RATE = {
  en: "You've reached the question limit for now. Please try again later; the tabs on this page cover Magdalena's experience in detail.",
  pl: "Osiągnięto limit pytań na ten moment. Spróbuj ponownie później; zakładki na tej stronie szczegółowo opisują doświadczenie Magdaleny.",
};

export function fallbackAnswer(reason: FallbackReason, lang: "en" | "pl", questionId: number | null) {
  const q = questionId !== null ? suggestedQuestions[questionId] : undefined;
  if (q && reason !== "rate_limited") {
    return { answer: lang === "pl" ? q.aPl : q.aEn, source: (lang === "pl" ? "Na podstawie: " : "Based on: ") + q.src, prepared: true };
  }
  return { answer: (reason === "rate_limited" ? RATE : GENERIC)[lang], source: null, prepared: false };
}
