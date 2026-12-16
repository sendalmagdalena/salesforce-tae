"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { IntentId, Lang, TopicId } from "@/lib/handoff";

/** Let's Connect workspace state, kept for the page session so it survives switching sections. */
export type HandoffState = {
  intent: IntentId | null;
  topics: TopicId[];
  /** Topics suggested from the chat that are still marked "From your chat". */
  suggested: TopicId[];
  /** Every topic ever suggested, so a topic the visitor removed is never added back automatically. */
  offered: TopicId[];
  cleared: boolean;
  prepared: boolean;
  message: string;
  /** The message as last generated and the selections it was built from, to tell visitor edits apart. */
  generated: { message: string; intent: IntentId | null; topics: TopicId[] } | null;
};
export const EMPTY_HANDOFF: HandoffState = { intent: null, topics: [], suggested: [], offered: [], cleared: false, prepared: false, message: "", generated: null };

/**
 * Page-session state shared by the chat and Let's Connect (release 0.5.4).
 * Held in memory only: nothing is stored in the browser or sent anywhere, and a reload clears it.
 */
type Session = {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** The visitor's own questions in this page session, used only for local topic matching. */
  questions: string[];
  addQuestion: (q: string) => void;
  /** Opens a portfolio section, e.g. "lets-connect". */
  goTo: (id: string) => void;
  handoff: HandoffState;
  setHandoff: (f: (h: HandoffState) => HandoffState) => void;
};

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ goTo, children }: { goTo: (id: string) => void; children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [questions, setQuestions] = useState<string[]>([]);
  const [handoff, setHandoffState] = useState<HandoffState>(EMPTY_HANDOFF);
  const addQuestion = useCallback((q: string) => setQuestions((qs) => [...qs, q].slice(-50)), []);
  const setHandoff = useCallback((f: (h: HandoffState) => HandoffState) => setHandoffState(f), []);
  const value = useMemo(
    () => ({ lang, setLang, questions, addQuestion, goTo, handoff, setHandoff }),
    [lang, questions, addQuestion, goTo, handoff, setHandoff],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const s = useContext(Ctx);
  if (s) return s;
  // Outside the provider (e.g. a component rendered on its own in a test): a harmless stand-in.
  return { lang: "en", setLang: () => {}, questions: [], addQuestion: () => {}, goTo: () => {}, handoff: EMPTY_HANDOFF, setHandoff: () => {} };
}
