"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { suggestedQuestions } from "@/content";
import { parseMarkdown, type Inline } from "@/lib/markdown";
import { appendExchange, type Turn } from "@/lib/history";
import { useSession } from "./Session";

type Lang = "en" | "pl";
type LimitKind = "temporary" | "visitor_daily" | "site_daily";
type Limit = { kind: LimitKind; retryAtMs: number };
type NewMessage =
  | { role: "user"; text: string }
  | { role: "note"; lang: Lang }
  | { role: "assistant"; text: string; kind: "live" | "prepared" | "notice"; source: string | null; lang: Lang; limited?: boolean };
type Message = NewMessage & { id: number };
type View = "closed" | "open" | "minimised";

const COPY = {
  en: {
    title: "Ask about Magdalena",
    fab: "Ask about Magdalena",
    subtitle: "AI portfolio assistant · approved evidence only",
    aiNote: "An AI assistant, not Magdalena. Answers can contain mistakes.",
    welcome: "Hello! I answer questions about Magdalena's experience using only the evidence in this portfolio. Ask anything, or start with a suggestion.",
    welcomeOffline: "Hello! Live questions are unavailable right now, but the suggested questions below have prepared answers about Magdalena.",
    chips: "Suggested questions",
    placeholder: "Ask about Magdalena…",
    label: "Your question",
    send: "Send question",
    privacy: "Please don't share personal information. Questions are not stored.",
    loading: "Preparing an answer…",
    live: "AI-generated from approved portfolio evidence. Magdalena can confirm any detail.",
    prepared: "Prepared answer",
    basedOn: "Based on: ",
    unavailable: "The assistant is unavailable right now. Try one of the suggested questions.",
    resend: "That question couldn't be sent. Please ask it again.",
    expand: "Expand chat",
    reduce: "Reduce chat size",
    minimise: "Minimise chat",
    close: "Close chat",
    restore: "Restore chat",
    saved: "Conversation saved",
    messages: (n: number) => `${n} message${n === 1 ? "" : "s"}`,
    you: "You asked",
    assistant: "Assistant",
    received: "New answer from the assistant.",
    group: "Answer language",
    conversation: "Conversation",
    noteLabel: "A note from Magdalena",
    noteTitle: "Let's continue the conversation, human to human.",
    noteP1: "I'm delighted that you're exploring my experience and asking questions. I built this AI assistant to give you an interactive introduction to my professional journey, but some of the best conversations happen between people.",
    noteP2: "I'd love to hear your questions directly, share more about my experience and discuss how I could contribute to Salesforce's success in Poland.",
    continueLabel: "Continue with Magdalena",
    still: "Suggested questions still have prepared answers.",
    temp: (time: string, mins: number) => `You can ask your next question at ${time}, ${mins < 1 ? "in less than a minute" : `in about ${mins} minute${mins === 1 ? "" : "s"}`}.`,
    visitorDay: (when: string) => `You've used today's live questions. You can ask more ${when}.`,
    siteDay: (when: string) => `The assistant has answered all the live questions it can today. It will be available again ${when}.`,
    tomorrow: "tomorrow",
    laterToday: (time: string) => `from ${time}`,
    phTemp: (time: string) => `Next question available at ${time}`,
    phDay: "Live questions return tomorrow",
    phLater: (time: string) => `Live questions return at ${time}`,
    paused: "Live questions are paused for now. See the note above.",
    locale: "en-GB",
  },
  pl: {
    title: "Zapytaj o Magdalenę",
    fab: "Zapytaj o Magdalenę",
    subtitle: "Asystent AI portfolio · tylko zatwierdzone informacje",
    aiNote: "Asystent AI, nie Magdalena. Odpowiedzi mogą zawierać błędy.",
    welcome: "Dzień dobry! Odpowiadam na pytania o doświadczenie Magdaleny wyłącznie na podstawie informacji z tego portfolio. Zadaj pytanie albo wybierz jedną z propozycji.",
    welcomeOffline: "Dzień dobry! Pytania na żywo są chwilowo niedostępne, ale proponowane pytania poniżej mają przygotowane odpowiedzi.",
    chips: "Proponowane pytania",
    placeholder: "Zapytaj o Magdalenę…",
    label: "Twoje pytanie",
    send: "Wyślij pytanie",
    privacy: "Nie podawaj danych osobowych. Pytania nie są zapisywane.",
    loading: "Przygotowuję odpowiedź…",
    live: "Odpowiedź wygenerowana przez AI na podstawie zatwierdzonych informacji. Szczegóły może potwierdzić Magdalena.",
    prepared: "Przygotowana odpowiedź",
    basedOn: "Na podstawie: ",
    unavailable: "Asystent jest teraz niedostępny. Spróbuj jednego z proponowanych pytań.",
    resend: "Nie udało się wysłać tego pytania. Zadaj je ponownie.",
    expand: "Powiększ czat",
    reduce: "Zmniejsz czat",
    minimise: "Zminimalizuj czat",
    close: "Zamknij czat",
    restore: "Przywróć czat",
    saved: "Rozmowa zapisana",
    messages: (n: number) => `${n} ${n === 1 ? "wiadomość" : "wiadomości"}`,
    you: "Twoje pytanie",
    assistant: "Asystent",
    received: "Nowa odpowiedź asystenta.",
    group: "Język odpowiedzi",
    conversation: "Rozmowa",
    noteLabel: "Wiadomość od Magdaleny",
    noteTitle: "Porozmawiajmy dalej – jak człowiek z człowiekiem.",
    noteP1: "Bardzo się cieszę, że poznajesz moje doświadczenie i zadajesz pytania. Stworzyłam tego asystenta AI, aby w interaktywny sposób przedstawić moją ścieżkę zawodową, ale najlepsze rozmowy często toczą się między ludźmi.",
    noteP2: "Chętnie odpowiem na Twoje pytania osobiście, opowiem więcej o swoim doświadczeniu i porozmawiam o tym, jak mogłabym przyczynić się do sukcesu Salesforce w Polsce.",
    continueLabel: "Porozmawiaj z Magdaleną",
    still: "Proponowane pytania nadal mają przygotowane odpowiedzi.",
    temp: (time: string, mins: number) => `Kolejne pytanie możesz zadać o ${time}, ${mins < 1 ? "czyli za niecałą minutę" : `czyli za około ${mins === 1 ? "minutę" : mins <= 4 ? `${mins} minuty` : `${mins} minut`}`}.`,
    visitorDay: (when: string) => `Wykorzystano dzisiejszy limit pytań na żywo. Kolejne pytania możesz zadać ${when}.`,
    siteDay: (when: string) => `Asystent odpowiedział już dziś na wszystkie pytania na żywo, na które mógł. Będzie ponownie dostępny ${when}.`,
    tomorrow: "jutro",
    laterToday: (time: string) => `od ${time}`,
    phTemp: (time: string) => `Kolejne pytanie o ${time}`,
    phDay: "Pytania na żywo wrócą jutro",
    phLater: (time: string) => `Pytania na żywo wrócą o ${time}`,
    paused: "Pytania na żywo są chwilowo wstrzymane. Szczegóły w wiadomości powyżej.",
    locale: "pl-PL",
  },
};

const MOBILE_QUERY = "(max-width: 640px)";

function Icon({ d, size = 18 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
const I = {
  chat: "M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z",
  send: "M5 12h14M13 6l6 6-6 6",
  minus: "M5 12h14",
  down: "M6 9l6 6 6-6",
  up: "M6 15l6-6 6 6",
  close: "M6 6l12 12M18 6L6 18",
  expand: "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7",
  shrink: "M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  arrow: "M5 12h14M13 6l6 6-6 6",
  clock: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
};

function Logo({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="15" cy="15" r="12" fill="none" stroke="#00A1E0" strokeWidth="3" strokeDasharray="66 10" strokeLinecap="round" />
      <circle cx="15" cy="3" r="3" fill="#FFFFFF" />
    </svg>
  );
}

function Runs({ runs }: { runs: Inline[] }) {
  return (
    <>
      {runs.map((r, i) => (r.strong ? <strong key={i}>{r.text}</strong> : <Fragment key={i}>{r.text}</Fragment>))}
    </>
  );
}

/** Renders an answer's Markdown as React text nodes only: no HTML from the model is ever inserted. */
export function AnswerText({ text }: { text: string }) {
  const blocks = parseMarkdown(text);
  return (
    <div className="chat-md">
      {blocks.map((b, i) =>
        b.type === "p" ? (
          <p key={i}><Runs runs={b.inlines} /></p>
        ) : b.type === "ul" ? (
          <ul key={i}>{b.items.map((it, k) => <li key={k}><Runs runs={it} /></li>)}</ul>
        ) : (
          <ol key={i} start={b.start}>{b.items.map((it, k) => <li key={k}><Runs runs={it} /></li>)}</ol>
        ),
      )}
    </div>
  );
}

function clock(ms: number, locale: string) {
  return new Date(ms).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}
function sameLocalDay(a: number, b: number) {
  return new Date(a).toDateString() === new Date(b).toDateString();
}
/** The status line and input placeholder for an active limit, in the visitor's own time zone. */
export function limitText(limit: Limit, nowMs: number, lang: Lang) {
  const c = COPY[lang];
  const time = clock(limit.retryAtMs, c.locale);
  if (limit.kind === "temporary") {
    const left = limit.retryAtMs - nowMs;
    return { status: c.temp(time, left < 60_000 ? 0 : Math.ceil(left / 60_000)), placeholder: c.phTemp(time) };
  }
  const today = sameLocalDay(limit.retryAtMs, nowMs);
  const when = today ? c.laterToday(time) : c.tomorrow;
  return { status: (limit.kind === "visitor_daily" ? c.visitorDay : c.siteDay)(when), placeholder: today ? c.phLater(time) : c.phDay };
}

function LimitNote({ lang, onContinue }: { lang: Lang; onContinue: () => void }) {
  const c = COPY[lang];
  return (
    <article className="chat-note" aria-labelledby={`chat-note-title-${lang}`} lang={lang}>
      <div className="chat-note-head">
        <span className="chat-note-avatar" aria-hidden="true">MS</span>
        <span className="chat-note-label">{c.noteLabel}</span>
      </div>
      <h3 id={`chat-note-title-${lang}`} className="chat-note-title" tabIndex={-1}>{c.noteTitle}</h3>
      <p>{c.noteP1}</p>
      <p>{c.noteP2}</p>
      <div className="chat-note-sign">— Magdalena</div>
      <button type="button" className="chat-note-contact" onClick={onContinue}>
        <Icon d={I.person} size={16} />
        {c.continueLabel}
        <Icon d={I.arrow} size={16} />
      </button>
    </article>
  );
}

const FOCUSABLE = 'button:not([disabled]), textarea:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

export default function Assistant() {
  const [view, setView] = useState<View>("closed");
  const [big, setBig] = useState(false);
  const [mobile, setMobile] = useState(false);
  // Language and the visitor's questions are shared with Let's Connect for the page session (memory only).
  const { lang, setLang, addQuestion, goTo } = useSession();
  const [live, setLive] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [history, setHistory] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [limit, setLimit] = useState<Limit | null>(null);
  const [noteShown, setNoteShown] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const nextId = useRef(1);
  const fabRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLButtonElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const lastRef = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<"window" | "fab" | "restore" | null>(null);

  const t = COPY[lang];

  useEffect(() => {
    fetch("/api/ask", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { live?: boolean }) => setLive(!!d.live))
      .catch(() => setLive(false));
  }, []);

  // While a limit applies, keep the time shown current and lift the limit when it resets.
  useEffect(() => {
    if (!limit) return;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= limit.retryAtMs) setLimit(null);
    };
    tick();
    const id = window.setInterval(tick, 15_000);
    const end = window.setTimeout(tick, Math.max(0, limit.retryAtMs - Date.now()) + 250);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(end);
    };
  }, [limit]);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // On phones the chat covers the screen, so the page behind it must not scroll.
  useEffect(() => {
    if (!(mobile && view === "open")) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobile, view]);

  // Focus management after a view change.
  useEffect(() => {
    const target = focusAfter.current;
    focusAfter.current = null;
    if (target === "window") (inputRef.current && !inputRef.current.disabled ? inputRef.current : headingRef.current)?.focus();
    else if (target === "fab") fabRef.current?.focus();
    else if (target === "restore") restoreRef.current?.focus();
  }, [view]);

  // When a limit starts, the question box is disabled; move focus to the note (or the chat heading) so it is not lost.
  const focusLimit = useRef(false);
  useEffect(() => {
    if (!focusLimit.current || view !== "open") return;
    focusLimit.current = false;
    const titles = windowRef.current?.querySelectorAll<HTMLElement>(".chat-note-title");
    const last = messages[messages.length - 1];
    if (last?.role === "note" && titles?.length) titles[titles.length - 1].focus();
    else headingRef.current?.focus();
  }, [messages, view]);

  // Keep the newest message in view: the start of a new answer, or the bottom for a question or the loading state.
  useLayoutEffect(() => {
    if (view !== "open") return;
    const list = listRef.current;
    if (!list) return;
    const last = messages[messages.length - 1];
    if (!busy && last && last.role !== "user" && lastRef.current) {
      list.scrollTop = Math.max(0, lastRef.current.offsetTop - list.offsetTop - 12);
    } else {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages, busy, view]);

  const open = useCallback(() => {
    focusAfter.current = "window";
    setView("open");
  }, []);
  const close = useCallback(() => {
    focusAfter.current = "fab";
    setView("closed");
  }, []);
  // Human Handoff: close the chat (the conversation is kept) and open Let's Connect. No AI call, works during any limit.
  const continueWithMagdalena = useCallback(() => {
    focusAfter.current = null;
    setView("closed");
    goTo("lets-connect");
  }, [goTo]);
  const minimise = useCallback(() => {
    focusAfter.current = "restore";
    setView("minimised");
  }, []);

  const add = (m: NewMessage) => {
    const id = nextId.current++;
    setMessages((ms) => [...ms, { ...m, id }]);
  };

  function prepared(i: number, l: Lang): NewMessage {
    const q = suggestedQuestions[i];
    return { role: "assistant", text: l === "pl" ? q.aPl : q.aEn, kind: "prepared", source: COPY[l].basedOn + q.src, lang: l };
  }

  const limitActive = !!limit && now < limit.retryAtMs;

  async function ask(question: string, questionId: number | null) {
    if (busy) return;
    const l = lang;
    if (limitActive && questionId === null) return;
    add({ role: "user", text: question });
    addQuestion(question);
    setDraft("");
    // Prepared answers need no live call: offline, or while a limit applies. They cost nothing and are not counted.
    if (!live || limitActive) {
      if (questionId !== null) {
        add(prepared(questionId, l));
        setAnnounce(COPY[l].received);
      }
      return;
    }
    setBusy(true);
    try {
      const r = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, lang: l, history, questionId }),
      });
      if (r.status === 400) {
        // Should not happen now that history is built to fit; if it does, start a fresh context
        // so the visitor's next question is accepted. Nothing is resent automatically.
        setHistory([]);
        add(questionId !== null ? prepared(questionId, l) : { role: "assistant", text: COPY[l].resend, kind: "notice", source: null, lang: l });
        return;
      }
      const d = (await r.json()) as {
        status?: string; answer?: string; source?: string | null; prepared?: boolean; limited?: boolean;
        limit?: { kind?: string; retryAt?: string };
      };
      const retryAtMs = d.limit?.retryAt ? Date.parse(d.limit.retryAt) : NaN;
      const kind = d.limit?.kind;
      const newLimit: Limit | null =
        (kind === "temporary" || kind === "visitor_daily" || kind === "site_daily") && Number.isFinite(retryAtMs) ? { kind, retryAtMs } : null;
      if (newLimit) {
        setNow(Date.now());
        setLimit(newLimit);
      }
      if (newLimit && !d.prepared) {
        focusLimit.current = true;
        // A typed question hit a limit: Magdalena's note the first time, then a short pointer to it.
        if (!noteShown) {
          add({ role: "note", lang: l });
          setNoteShown(true);
        } else add({ role: "assistant", text: COPY[l].paused, kind: "notice", source: null, lang: l });
        const lt = limitText(newLimit, Date.now(), l);
        setAnnounce(`${COPY[l].noteTitle} ${lt.status}`);
        return;
      }
      if (d.status === "ok" && d.answer) {
        add({ role: "assistant", text: d.answer, kind: "live", source: null, lang: l });
        // The answer stays in full on screen; the copy kept as context always fits the server's limits.
        const answer = d.answer;
        setHistory((h) => appendExchange(h, question, answer));
      } else if (d.answer) {
        add({ role: "assistant", text: d.answer, kind: d.prepared ? "prepared" : "notice", source: d.source ? COPY[l].basedOn + d.source : null, lang: l });
      } else throw new Error("no answer");
    } catch {
      add(questionId !== null ? prepared(questionId, l) : { role: "assistant", text: COPY[l].unavailable, kind: "notice", source: null, lang: l });
    } finally {
      setBusy(false);
      setAnnounce((a) => (a.startsWith(COPY[l].noteTitle) ? a : COPY[l].received));
    }
  }

  function submit() {
    const q = draft.trim();
    if (q.length < 2 || busy || !live || limitActive) return;
    void ask(q, null);
  }

  function onWindowKey(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
      return;
    }
    // On phones the chat is modal: keep Tab inside it.
    if (e.key === "Tab" && mobile && windowRef.current) {
      const items = Array.from(windowRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  function onInputKey(e: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  const count = messages.filter((m) => m.role !== "note").length;
  const lt = limitActive && limit ? limitText(limit, now, lang) : null;
  const pl = lang === "pl";
  const lastAssistantId = [...messages].reverse().find((m) => m.role !== "user")?.id;

  return (
    <>
      <div className="sr-only" aria-live="polite">{announce}</div>

      {view === "closed" && (
        <button ref={fabRef} type="button" className="chat-fab" onClick={open} aria-haspopup="dialog" aria-expanded="false" aria-controls="chat-window" aria-label={count ? `${t.fab}, ${t.messages(count)}` : t.fab}>
          <Icon d={I.chat} size={20} />
          <span className="chat-fab-label">{t.fab}</span>
          {count > 0 && <span className="chat-fab-count" aria-hidden="true">{count}</span>}
        </button>
      )}

      {view === "minimised" && (
        <div className="chat-min">
          <button ref={restoreRef} type="button" className="chat-min-restore" onClick={open} aria-expanded="false" aria-controls="chat-window" aria-label={`${t.restore}: ${count ? t.messages(count) : t.saved}`}>
            <span className="chat-avatar chat-avatar-sm"><Logo size={20} /></span>
            <span className="chat-min-text">
              <span className="chat-min-title">{t.fab}</span>
              <span className="chat-min-sub">{count ? t.messages(count) : t.saved}</span>
            </span>
            <Icon d={I.up} />
          </button>
          <button type="button" className="chat-icon-btn" onClick={close} aria-label={t.close} title={t.close}>
            <Icon d={I.close} />
          </button>
        </div>
      )}

      <div
        id="chat-window"
        ref={windowRef}
        role="dialog"
        aria-modal={mobile ? true : undefined}
        aria-labelledby="chat-title"
        lang={lang}
        className={`chat-window${big ? " chat-window-big" : ""}`}
        hidden={view !== "open"}
        onKeyDown={onWindowKey}
      >
        <div className="chat-head">
          <div className="chat-head-row">
            <span className="chat-avatar"><Logo size={24} /></span>
            <div className="chat-head-text">
              <h2 id="chat-title" ref={headingRef} tabIndex={-1} className="chat-title">{t.title}</h2>
              <div className="chat-subtitle">{t.subtitle}</div>
            </div>
            {!mobile && (
              <button type="button" className="chat-icon-btn" onClick={() => setBig((b) => !b)} aria-label={big ? t.reduce : t.expand} title={big ? t.reduce : t.expand} aria-pressed={big}>
                <Icon d={big ? I.shrink : I.expand} />
              </button>
            )}
            <button type="button" className="chat-icon-btn" onClick={minimise} aria-label={t.minimise} title={t.minimise}>
              <Icon d={mobile ? I.down : I.minus} />
            </button>
            <button type="button" className="chat-icon-btn" onClick={close} aria-label={t.close} title={t.close}>
              <Icon d={I.close} />
            </button>
          </div>
          <div className="chat-head-row chat-head-row2">
            <div className="chat-ainote">{t.aiNote}</div>
            <div className="lang chat-lang" role="group" aria-label={t.group}>
              <button type="button" aria-pressed={!pl} onClick={() => setLang("en")}>EN</button>
              <button type="button" aria-pressed={pl} onClick={() => setLang("pl")} lang="pl">PL</button>
            </div>
          </div>
        </div>

        <div ref={listRef} className="chat-list" aria-label={t.conversation} role="log" aria-busy={busy}>
          <div className="chat-bubble chat-bubble-ai">{live ? t.welcome : t.welcomeOffline}</div>

          {count === 0 && (
            <div className="chat-suggest">
              <div className="chat-suggest-title" id="chat-suggest-title">{t.chips}</div>
              <ul className="chat-suggest-list" aria-labelledby="chat-suggest-title">
                {suggestedQuestions.map((q, i) => (
                  <li key={q.en}>
                    <button type="button" className="chat-chip" disabled={busy} onClick={() => void ask(pl ? q.pl : q.en, i)} lang={pl ? "pl" : "en"}>
                      {pl ? q.pl : q.en}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {messages.map((m) =>
            m.role === "note" ? (
              <div key={m.id} ref={m.id === lastAssistantId ? lastRef : undefined} className="chat-row chat-row-note">
                <LimitNote lang={m.lang} onContinue={continueWithMagdalena} />
              </div>
            ) : m.role === "user" ? (
              <div key={m.id} className="chat-row chat-row-user">
                <span className="sr-only">{t.you}: </span>
                <div className="chat-bubble chat-bubble-user">{m.text}</div>
              </div>
            ) : (
              <div key={m.id} ref={m.id === lastAssistantId ? lastRef : undefined} className="chat-row chat-row-ai" lang={m.lang}>
                <span className="sr-only">{t.assistant}: </span>
                <div className="chat-bubble chat-bubble-ai">
                  <AnswerText text={m.text} />
                </div>
                {m.kind === "live" && <div className="chat-meta">{COPY[m.lang].live}</div>}
                {m.kind === "prepared" && (
                  <div className="chat-meta">
                    {COPY[m.lang].prepared}
                    {m.source ? ` · ${m.source}` : ""}
                  </div>
                )}
              </div>
            ),
          )}

          {busy && (
            <div className="chat-bubble chat-bubble-ai chat-loading" role="status">
              <span className="chat-dots" aria-hidden="true"><span /><span /><span /></span>
              <span>{t.loading}</span>
            </div>
          )}
        </div>

        <div className="chat-foot">
          {lt && (
            <div className="chat-limit" role="status">
              <Icon d={I.clock} size={16} />
              <span>
                <strong>{lt.status}</strong>
                <span className="chat-limit-sub">{t.still}</span>
              </span>
            </div>
          )}
          {count > 0 && (
            <div className="chat-chips-row" role="group" aria-label={t.chips}>
              {suggestedQuestions.map((q, i) => (
                <button key={q.en} type="button" className="chat-chip-sm" disabled={busy} onClick={() => void ask(pl ? q.pl : q.en, i)}>
                  {pl ? q.pl : q.en}
                </button>
              ))}
            </div>
          )}
          {live && (
            <form
              className="chat-form"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <label htmlFor="chat-input" className="sr-only">{t.label}</label>
              <textarea
                id="chat-input"
                ref={inputRef}
                className="chat-input"
                rows={1}
                maxLength={500}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onInputKey}
                placeholder={lt ? lt.placeholder : t.placeholder}
                disabled={!!lt}
                lang={pl ? "pl" : "en"}
              />
              <button type="submit" className="chat-send" disabled={busy || !!lt || draft.trim().length < 2} aria-label={t.send} title={t.send}>
                <Icon d={I.send} />
              </button>
            </form>
          )}
          <div className="chat-privacy">
            <span>{t.privacy}</span>
            {live && <span aria-hidden="true">{draft.length}/500</span>}
          </div>
          <button type="button" className="chat-continue" onClick={continueWithMagdalena}>
            <Icon d={I.person} size={14} />
            {t.continueLabel}
          </button>
        </div>
      </div>
    </>
  );
}
