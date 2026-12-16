"use client";

import { useEffect, useRef, useState } from "react";
import { CONTACT_EMAIL, INTENTS, TOPICS, buildMessage, matchTopics, type IntentId, type Lang, type TopicId } from "@/lib/handoff";
import { useSession } from "./Session";

export const HANDOFF_COPY = {
  en: {
    nav: "Let's Connect",
    eyebrow: "Human Handoff",
    headline: "Let's make it personal.",
    supporting: "From AI-powered discovery to human connection.",
    intro: "You've explored my professional journey. Let's turn your curiosity into a conversation.",
    invEyebrow: "The next step",
    langGroup: "Language",
    journeyLabel: "From AI discovery to personal connection",
    s1: "AI Discovery", s1chat: "Topics from your chat carried forward", s1none: "Optional: explore the portfolio and its AI assistant",
    s2: "Human Handoff", s2sub: "Optional: prepare a message",
    s3: "Personal Connection", s3sub: "Email Magdalena directly, at any time", s3ready: "Your message is ready to copy",
    lead: "Would you like help preparing a first message? These steps are optional.",
    q1: "How would you like to continue?", q2: "What would you like to discuss?", q3: "Prepare the conversation",
    optional: "Optional: choose any topics, or none.",
    fromChat: "From your chat",
    bannerTitle: "Suggested from your conversation with the AI assistant",
    bannerText: (n: number) => `${n} ${n === 1 ? "topic matches" : "topics match"} the questions you asked. Remove or change them freely. Your questions are not included in the message.`,
    clear: "Clear suggestions",
    prepare: "Prepare my conversation", update: "Update my message",
    hintPick: "Choose how you'd like to continue first.", hintReady: "Nothing is sent: you'll copy the message yourself.", hintUpdate: "Updating replaces any edits you made.",
    msgLabel: "Your message (editable)",
    copyMsg: "Copy message", copied: "Copied",
    msgNote: "Paste it into your own email to Magdalena. Nothing has been sent from this page.",
    msgCopied: "Message copied to your clipboard. Nothing has been sent.",
    copyFail: "Copying isn't available in this browser: select the text and copy it.",
    emailLabel: "Direct email", copyEmail: "Copy email", copyEmailAria: "Copy Magdalena's email address",
    emailNote: "No steps needed: email Magdalena directly whenever you like.",
    emailCopied: "Email address copied to your clipboard.",
    contactLabel: "Contact Magdalena",
  },
  pl: {
    nav: "Porozmawiajmy",
    eyebrow: "Przekazanie rozmowy",
    headline: "Przejdźmy do osobistej rozmowy.",
    supporting: "Od odkrywania z AI do rozmowy z człowiekiem.",
    intro: "Znasz już moją ścieżkę zawodową. Zamieńmy ciekawość w rozmowę.",
    invEyebrow: "Kolejny krok",
    langGroup: "Język",
    journeyLabel: "Od odkrywania z AI do osobistego kontaktu",
    s1: "Odkrywanie z AI", s1chat: "Tematy z Twojej rozmowy przeniesione dalej", s1none: "Opcjonalnie: poznaj portfolio i asystenta AI",
    s2: "Przekazanie rozmowy", s2sub: "Opcjonalnie: przygotuj wiadomość",
    s3: "Osobisty kontakt", s3sub: "Napisz do Magdaleny bezpośrednio, w dowolnym momencie", s3ready: "Twoja wiadomość jest gotowa do skopiowania",
    lead: "Chcesz przygotować pierwszą wiadomość? Te kroki są opcjonalne.",
    q1: "Jak chcesz kontynuować?", q2: "O czym chcesz porozmawiać?", q3: "Przygotuj rozmowę",
    optional: "Opcjonalnie: wybierz dowolne tematy albo żaden.",
    fromChat: "Z rozmowy",
    bannerTitle: "Zaproponowane na podstawie Twojej rozmowy z asystentem AI",
    bannerText: (n: number) =>
      `${n === 1 ? "1 temat pasuje" : `${n} ${n >= 2 && n <= 4 ? "tematy pasują" : "tematów pasuje"}`} do zadanych pytań. Możesz je dowolnie usunąć lub zmienić. Twoje pytania nie trafiają do wiadomości.`,
    clear: "Wyczyść propozycje",
    prepare: "Przygotuj wiadomość", update: "Zaktualizuj wiadomość",
    hintPick: "Najpierw wybierz, jak chcesz kontynuować.", hintReady: "Nic nie jest wysyłane: wiadomość skopiujesz samodzielnie.", hintUpdate: "Aktualizacja zastąpi Twoje zmiany.",
    msgLabel: "Twoja wiadomość (możesz ją edytować)",
    copyMsg: "Kopiuj wiadomość", copied: "Skopiowano",
    msgNote: "Wklej ją do własnej wiadomości e-mail do Magdaleny. Z tej strony nic nie zostało wysłane.",
    msgCopied: "Wiadomość skopiowana do schowka. Nic nie zostało wysłane.",
    copyFail: "Kopiowanie jest niedostępne w tej przeglądarce: zaznacz tekst i skopiuj go.",
    emailLabel: "Bezpośredni e-mail", copyEmail: "Kopiuj e-mail", copyEmailAria: "Kopiuj adres e-mail Magdaleny",
    emailNote: "Bez dodatkowych kroków: napisz do Magdaleny bezpośrednio, kiedy chcesz.",
    emailCopied: "Adres e-mail skopiowany do schowka.",
    contactLabel: "Kontakt z Magdaleną",
  },
};

function Icon({ d, size = 18 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
export const HI = {
  chat: "M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z",
  handoff: "M7 8h12l-3-3M17 16H5l3 3",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  check: "M5 12l5 5 9-10",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  spark: "M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z",
  arrow: "M5 12h14M13 6l6 6-6 6",
  intro: "M4 6h16v14H4zM4 10h16M9 3v4M15 3v4",
  opportunity: "M4 8h16v11H4zM9 8V5h6v3",
  experience: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z",
};

/** Copies text; falls back to selecting the element so the visitor can copy it by hand. */
async function copyText(text: string, fallbackEl: HTMLElement | null): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to selection */
  }
  if (fallbackEl) {
    if (fallbackEl instanceof HTMLTextAreaElement) fallbackEl.select();
    else {
      const r = document.createRange();
      r.selectNodeContents(fallbackEl);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(r);
    }
  }
  return false;
}

function useCopied(): [string | null, (key: string, ok: boolean) => void] {
  const [state, setState] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [
    state,
    (key, ok) => {
      setState(ok ? key : `${key}-fail`);
      window.clearTimeout(timer.current);
      if (ok) timer.current = window.setTimeout(() => setState(null), 2500);
    },
  ];
}

export function LanguageSwitch({ className = "" }: { className?: string }) {
  const { lang, setLang } = useSession();
  const t = HANDOFF_COPY[lang];
  return (
    <div className={`lang hf-lang ${className}`} role="group" aria-label={t.langGroup}>
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
      <button type="button" aria-pressed={lang === "pl"} onClick={() => setLang("pl")} lang="pl">PL</button>
    </div>
  );
}

export function ContactCard() {
  const { lang } = useSession();
  const t = HANDOFF_COPY[lang];
  const emailRef = useRef<HTMLSpanElement>(null);
  const [copied, setCopied] = useCopied();
  const ok = copied === "email";
  const fail = copied === "email-fail";
  return (
    <aside className="hf-card hf-contact" aria-labelledby="hf-contact-name">
      <div className="hf-contact-head">
        <span className="hf-avatar" aria-hidden="true">MS</span>
        <h2 id="hf-contact-name" className="hf-contact-name">Magdalena Sendal</h2>
      </div>
      <div className="hf-email-block">
        <span className="hf-label" id="hf-email-label">{t.emailLabel}</span>
        <span ref={emailRef} className="hf-email" aria-labelledby="hf-email-label">{CONTACT_EMAIL}</span>
      </div>
      <button type="button" className={`hf-btn-outline${ok ? " is-done" : ""}`} aria-label={ok ? t.copied : t.copyEmailAria}
        onClick={async () => setCopied("email", await copyText(CONTACT_EMAIL, emailRef.current))}>
        <Icon d={ok ? HI.check : HI.copy} size={16} />
        {ok ? t.copied : t.copyEmail}
      </button>
      <p className="hf-note" role="status">{fail ? t.copyFail : ok ? t.emailCopied : t.emailNote}</p>
    </aside>
  );
}

export function HandoffInvite() {
  const { lang, goTo } = useSession();
  const t = HANDOFF_COPY[lang];
  return (
    <section className="hf-invite" aria-labelledby="hf-invite-title">
      <span className="hf-avatar hf-avatar-lg" aria-hidden="true">MS</span>
      <div className="hf-invite-text">
        <div className="hf-eyebrow hf-eyebrow-sky">{t.invEyebrow}</div>
        <h2 id="hf-invite-title" className="hf-invite-title">{t.headline}</h2>
        <p>{t.intro}</p>
      </div>
      <button type="button" className="hf-invite-btn" onClick={() => goTo("lets-connect")}>
        {t.nav}
        <Icon d={HI.arrow} />
      </button>
    </section>
  );
}

export default function LetsConnect() {
  const { lang, questions, handoff: h, setHandoff } = useSession();
  const t = HANDOFF_COPY[lang];
  const msgRef = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useCopied();

  // Context-aware handoff: suggest topics from the visitor's own questions, locally. A topic the visitor
  // removed, or all suggestions after "Clear suggestions", is never added back automatically.
  useEffect(() => {
    if (h.cleared) return;
    const fresh = matchTopics(questions).filter((id) => !h.offered.includes(id));
    if (!fresh.length) return;
    setHandoff((s) => ({
      ...s,
      offered: [...s.offered, ...fresh],
      suggested: [...s.suggested, ...fresh],
      topics: Array.from(new Set([...s.topics, ...fresh])),
    }));
  }, [questions, h.cleared, h.offered, setHandoff]);

  // Switching language rebuilds an unedited message in the new language; an edited one is left alone.
  const prevLang = useRef(lang);
  useEffect(() => {
    const before = prevLang.current;
    prevLang.current = lang;
    if (before === lang) return;
    setHandoff((s) => {
      if (!s.prepared || !s.generated || s.message !== s.generated.message) return s; // edited by the visitor: keep it
      const message = buildMessage(lang, s.generated.intent, s.generated.topics);
      return { ...s, message, generated: { ...s.generated, message } };
    });
  }, [lang, setHandoff]);

  const activeSuggested = h.suggested.filter((id) => h.topics.includes(id));
  const fresh = buildMessage(lang, h.intent, h.topics);
  const changed = h.prepared && fresh !== h.message;
  const copiedMsg = copied === "msg";
  const failMsg = copied === "msg-fail";

  const toggle = (id: TopicId) =>
    setHandoff((s) => (s.topics.includes(id) ? { ...s, topics: s.topics.filter((x) => x !== id) } : { ...s, topics: [...s.topics, id] }));
  const pick = (id: IntentId) => setHandoff((s) => ({ ...s, intent: id }));
  const prepare = () => {
    setHandoff((s) => {
      const message = buildMessage(lang, s.intent, s.topics);
      return { ...s, prepared: true, message, generated: { message, intent: s.intent, topics: s.topics } };
    });
    window.setTimeout(() => msgRef.current?.focus(), 0);
  };

  const stage = (state: "done" | "now" | "next") => `hf-stage hf-stage-${state}`;

  return (
    <div className="hf">
      <div className="hf-head">
        <div className="hf-head-text">
          <div className="hf-eyebrow">{t.eyebrow}</div>
          <h1 className="hf-title">{t.headline}</h1>
          <p className="hf-supporting">{t.supporting}</p>
          <p className="body">{t.intro}</p>
        </div>
        <LanguageSwitch />
      </div>

      <ol className="hf-journey" aria-label={t.journeyLabel}>
        <li className={stage(questions.length ? "done" : "next")}>
          <span className="hf-stage-icon"><Icon d={HI.chat} size={17} /></span>
          <span className="hf-stage-text"><strong>{t.s1}</strong><span>{questions.length ? t.s1chat : t.s1none}</span></span>
        </li>
        <li className={stage(h.prepared ? "done" : "now")} aria-current={h.prepared ? undefined : "step"}>
          <span className="hf-stage-icon"><Icon d={HI.handoff} size={17} /></span>
          <span className="hf-stage-text"><strong>{t.s2}</strong><span>{t.s2sub}</span></span>
        </li>
        <li className={stage(h.prepared ? "now" : "next")} aria-current={h.prepared ? "step" : undefined}>
          <span className="hf-stage-icon"><Icon d={HI.person} size={17} /></span>
          <span className="hf-stage-text"><strong>{t.s3}</strong><span>{h.prepared ? t.s3ready : t.s3sub}</span></span>
        </li>
      </ol>

      <div className="hf-layout">
        {/* Direct contact first in reading order, so it is never behind the optional steps. */}
        <div className="hf-side">
          <ContactCard />
        </div>

        <div className="hf-steps">
          <p className="body hf-lead">{t.lead}</p>

          <section className="hf-card" aria-labelledby="hf-q1">
            <h3 id="hf-q1" className="hf-step-title"><span className="hf-step-num" aria-hidden="true">1</span>{t.q1}</h3>
            <div className="hf-intents" role="radiogroup" aria-labelledby="hf-q1">
              {INTENTS.map((i) => {
                const on = h.intent === i.id;
                return (
                  <button key={i.id} type="button" role="radio" aria-checked={on} className={`hf-intent${on ? " is-on" : ""}`} onClick={() => pick(i.id)}>
                    <span className="hf-intent-icon"><Icon d={HI[i.id === "intro" ? "intro" : i.id === "opportunity" ? "opportunity" : "experience"]} /></span>
                    <span className="hf-intent-label">{lang === "pl" ? i.pl : i.en}</span>
                    {on && <span className="hf-intent-check"><Icon d={HI.check} /></span>}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="hf-card" aria-labelledby="hf-q2">
            <h3 id="hf-q2" className="hf-step-title"><span className="hf-step-num" aria-hidden="true">2</span>{t.q2}</h3>
            {activeSuggested.length > 0 && (
              <div className="hf-banner">
                <span className="hf-banner-icon"><Icon d={HI.spark} /></span>
                <div className="hf-banner-text">
                  <strong>{t.bannerTitle}</strong>
                  <span>{t.bannerText(activeSuggested.length)}</span>
                </div>
                <button type="button" className="hf-btn-small"
                  onClick={() => setHandoff((s) => ({ ...s, topics: s.topics.filter((id) => !s.suggested.includes(id)), suggested: [], cleared: true }))}>
                  {t.clear}
                </button>
              </div>
            )}
            <div className="hf-chips" role="group" aria-labelledby="hf-q2">
              {TOPICS.map((tp) => {
                const on = h.topics.includes(tp.id);
                const sug = activeSuggested.includes(tp.id);
                const label = lang === "pl" ? tp.pl : tp.en;
                return (
                  <button key={tp.id} type="button" aria-pressed={on} className={`hf-chip${on ? " is-on" : ""}`} onClick={() => toggle(tp.id)}
                    aria-label={sug ? `${label}, ${t.fromChat.toLowerCase()}` : undefined}>
                    {on && <Icon d={HI.check} size={14} />}
                    {label}
                    {sug && <span className="hf-tag" aria-hidden="true"><Icon d={HI.spark} size={10} />{t.fromChat}</span>}
                  </button>
                );
              })}
            </div>
            <p className="hf-note">{t.optional}</p>
          </section>

          <section className="hf-card" aria-labelledby="hf-q3">
            <h3 id="hf-q3" className="hf-step-title"><span className="hf-step-num" aria-hidden="true">3</span>{t.q3}</h3>
            <div className="hf-prepare-row">
              <button type="button" className="hf-btn-primary" onClick={prepare} disabled={!h.intent} aria-describedby="hf-prep-hint">
                <Icon d={HI.spark} />
                {h.prepared ? t.update : t.prepare}
              </button>
              <span id="hf-prep-hint" className="hf-note">{!h.intent ? t.hintPick : changed ? t.hintUpdate : t.hintReady}</span>
            </div>
            {h.prepared && (
              <div className="hf-message">
                <label htmlFor="hf-msg" className="hf-label">{t.msgLabel}</label>
                <textarea id="hf-msg" ref={msgRef} className="hf-textarea" value={h.message} lang={lang}
                  rows={Math.max(8, h.message.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 70)), 1))}
                  onChange={(e) => {
                    const v = e.target.value;
                    setHandoff((s) => ({ ...s, message: v }));
                  }} />
                <div className="hf-prepare-row">
                  <button type="button" className={`hf-btn-outline${copiedMsg ? " is-done" : ""}`}
                    onClick={async () => setCopied("msg", await copyText(h.message, msgRef.current))}>
                    <Icon d={copiedMsg ? HI.check : HI.copy} size={16} />
                    {copiedMsg ? t.copied : t.copyMsg}
                  </button>
                  <span className="hf-note" role="status">{failMsg ? t.copyFail : copiedMsg ? t.msgCopied : t.msgNote}</span>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export type { Lang };
