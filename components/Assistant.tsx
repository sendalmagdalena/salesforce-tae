"use client";

import { useEffect, useState } from "react";
import { suggestedQuestions } from "@/content";

type Turn = { role: "user" | "assistant"; content: string };
type Shown = { text: string; source: string | null; kind: "prepared" | "live" | "notice"; limited?: boolean };

export default function Assistant() {
  const [lang, setLang] = useState<"en" | "pl">("en");
  const [live, setLive] = useState(false);
  const [sel, setSel] = useState<number | null>(0);
  const [shown, setShown] = useState<Shown>({ text: suggestedQuestions[0].aEn, source: "Based on: " + suggestedQuestions[0].src, kind: "prepared" });
  const [history, setHistory] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ask", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { live?: boolean }) => setLive(!!d.live))
      .catch(() => setLive(false));
  }, []);

  const pl = lang === "pl";

  function showPrepared(i: number, l: "en" | "pl" = lang) {
    const q = suggestedQuestions[i];
    setShown({ text: l === "pl" ? q.aPl : q.aEn, source: (l === "pl" ? "Na podstawie: " : "Based on: ") + q.src, kind: "prepared" });
  }

  async function send(question: string, questionId: number | null) {
    setBusy(true);
    setAsked(question);
    try {
      const r = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, lang, history, questionId }),
      });
      const d = (await r.json()) as { status?: string; answer?: string; source?: string | null; prepared?: boolean; limited?: boolean };
      if (d.status === "ok" && d.answer) {
        setShown({ text: d.answer, source: null, kind: "live" });
        setHistory((h) => [...h, { role: "user" as const, content: question }, { role: "assistant" as const, content: d.answer! }].slice(-8));
      } else if (d.answer) {
        setShown({ text: d.answer, source: d.source ?? null, kind: d.prepared ? "prepared" : "notice", limited: d.limited });
      } else throw new Error("no answer");
    } catch {
      if (questionId !== null) showPrepared(questionId);
      else setShown({ text: pl ? "Asystent jest teraz niedostępny. Spróbuj jednego z przykładowych pytań." : "The assistant is unavailable right now. Try one of the suggested questions.", source: null, kind: "notice" });
    } finally {
      setBusy(false);
    }
  }

  function pick(i: number) {
    setSel(i);
    const q = suggestedQuestions[i];
    if (live) void send(pl ? q.pl : q.en, i);
    else {
      setAsked(null);
      showPrepared(i);
    }
  }

  function switchLang(l: "en" | "pl") {
    setLang(l);
    if (!live && sel !== null) showPrepared(sel, l);
  }

  return (
    <div className="assistant">
      <div className="assistant-head">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>Ask about Magdalena</div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "var(--ice)" }}>AI PORTFOLIO ASSISTANT</div>
          </div>
          <div className="lang" role="group" aria-label="Answer language">
            <button aria-pressed={!pl} onClick={() => switchLang("en")}>EN</button>
            <button aria-pressed={pl} onClick={() => switchLang("pl")}>PL</button>
          </div>
        </div>
        <div style={{ fontSize: 13, color: "var(--ice)", lineHeight: 1.4 }}>
          {pl
            ? "Odpowiada na pytania o Magdalenę wyłącznie na podstawie zatwierdzonych informacji z tego portfolio. To AI, nie Magdalena."
            : "Answers about Magdalena from this portfolio's approved evidence only. It is an AI, not Magdalena."}
        </div>
      </div>
      <div className="assistant-body">
        <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.06em" }}>{pl ? "PRZYKŁADOWE PYTANIA" : "SUGGESTED QUESTIONS"}</div>
        <div className="stack-sm">
          {suggestedQuestions.map((q, i) => (
            <button key={q.en} className="qbtn" aria-pressed={sel === i} disabled={busy} onClick={() => pick(i)}>
              {pl ? q.pl : q.en}
            </button>
          ))}
        </div>

        <div className={shown.limited ? "status status-warn" : "answer"} aria-live="polite" aria-busy={busy}>
          {asked && <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-3)" }}>{asked}</div>}
          <div>{busy ? (pl ? "Przygotowuję odpowiedź…" : "Preparing an answer…") : shown.text}</div>
          {!busy && shown.source && <div className="muted" style={{ fontSize: 12 }}>{shown.source}</div>}
          {!busy && shown.kind === "live" && (
            <div className="muted" style={{ fontSize: 12 }}>
              {pl ? "Odpowiedź wygenerowana przez AI na podstawie zatwierdzonych informacji. Szczegóły może potwierdzić Magdalena." : "AI-generated from approved portfolio evidence. Magdalena can confirm any detail."}
            </div>
          )}
          {!busy && shown.kind === "prepared" && !live && (
            <div className="muted" style={{ fontSize: 12 }}>{pl ? "Przygotowana odpowiedź." : "Prepared answer."}</div>
          )}
        </div>

        {live ? (
          <form
            className="stack-sm"
            onSubmit={(e) => {
              e.preventDefault();
              const q = draft.trim();
              if (q.length < 2 || busy) return;
              setSel(null);
              setDraft("");
              void send(q, null);
            }}
          >
            <label className="field" htmlFor="ask-input">{pl ? "Twoje pytanie" : "Your question"}</label>
            <textarea id="ask-input" className="input" rows={2} maxLength={500} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={pl ? "Zapytaj o doświadczenie Magdaleny" : "Ask about Magdalena's experience"} />
            <button className="btn btn-primary" type="submit" disabled={busy || draft.trim().length < 2} style={{ alignSelf: "flex-start" }}>{pl ? "Zapytaj" : "Ask"}</button>
          </form>
        ) : (
          <div className="muted" style={{ fontSize: 12 }}>{pl ? "Pytania na żywo są chwilowo niedostępne; przykładowe pytania mają przygotowane odpowiedzi." : "Live questions are unavailable right now; suggested questions have prepared answers."}</div>
        )}
        <div className="muted" style={{ fontSize: 11, borderTop: "1px solid var(--line-soft)", paddingTop: 10 }}>
          {pl ? "Nie podawaj danych osobowych. Pytania nie są zapisywane." : "Please don't share personal information. Questions are not stored."}
        </div>
      </div>
    </div>
  );
}
