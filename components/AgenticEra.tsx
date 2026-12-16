"use client";

import { useState } from "react";
import { capabilities, claudeforceRows, exploringQuestions, learningItems, DISCLAIMER } from "@/content";

function CapButton({ k, sel, onPick, big = false, tall = false }: { k: string; sel: string; onPick: (k: string) => void; big?: boolean; tall?: boolean }) {
  const c = capabilities[k];
  const on = sel === k;
  const centre = k === "agentforce" || k === "c360";
  return (
    <button
      onClick={() => onPick(k)}
      aria-pressed={on}
      style={{
        width: "100%", minHeight: big ? 64 : 48, height: tall ? "100%" : undefined, padding: "8px 12px", borderRadius: 12,
        border: "1px solid var(--blue)", background: on ? "var(--navy)" : centre ? "var(--ice)" : "var(--white)",
        color: on ? "var(--white)" : "var(--navy)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, textAlign: "center",
      }}
    >
      <span style={{ fontSize: big ? 17 : 14, fontWeight: 700 }}>{c.name}</span>
      <span style={{ fontSize: 11, fontWeight: 600 }}>{c.tag}</span>
    </button>
  );
}

export default function AgenticEra() {
  const [sel, setSel] = useState("agentforce");
  const c = capabilities[sel];
  const rows: [string, string, boolean][] = [
    ["What it does", c.does, false],
    ["Customer problem", c.problem, false],
    ["Outcomes to measure", c.outcomes, false],
    ["Illustrative Polish use case", c.poland, false],
    ["What transfers from my experience", c.transfers, true],
    ["What I still need to learn", c.learn, true],
  ];
  const label = (t: string) => <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "var(--text-3)" }}>{t}</div>;
  return (
    <section className="stack" style={{ gap: 16 }} aria-labelledby="ae-title">
      <div>
        <h1 id="ae-title" className="page-title">The Agentic Era</h1>
        <p className="lead">How I understand Salesforce&apos;s platform today, with Customer 360 and Agentforce at the centre, and where my experience transfers to agentic transformation for Polish customers. A learning module: I have not sold or implemented Agentforce.</p>
      </div>

      <div className="card stack" style={{ padding: 18, gap: 10 }}>
        <div className="row" style={{ justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>How the pieces fit · select a capability</div>
          <div className="muted" style={{ fontSize: 12 }}>My map, from Salesforce&apos;s official announcements</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "stretch" }}>
          <div style={{ flex: "1 1 110px", display: "flex" }}><CapButton k="headless" sel={sel} onPick={setSel} tall /></div>
          <div style={{ flex: "999 1 300px", minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            {label("WHERE PEOPLE WORK")}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
              <CapButton k="aiforce" sel={sel} onPick={setSel} />
              <CapButton k="slack" sel={sel} onPick={setSel} />
              <CapButton k="claudeforce" sel={sel} onPick={setSel} />
            </div>
            {label("AGENTS AND APPLICATIONS · NAMED IN THE ROLE")}
            <CapButton k="agentforce" sel={sel} onPick={setSel} big />
            <CapButton k="c360" sel={sel} onPick={setSel} big />
            {label("DATA")}
            <CapButton k="data360" sel={sel} onPick={setSel} />
          </div>
          <div style={{ flex: "1 1 110px", display: "flex" }}><CapButton k="trust" sel={sel} onPick={setSel} tall /></div>
        </div>
      </div>

      <div className="card stack" aria-live="polite">
        <div className="row" style={{ gap: 10, alignItems: "baseline" }}>
          <h2 style={{ fontSize: 22 }}>{c.name}</h2>
          <span className="muted">{c.tag}</span>
        </div>
        <div className="grid" style={{ ["--min" as string]: "260px", gap: 10 }}>
          {rows.map(([l, t, own]) => (
            <div key={l} className="stack-sm" style={{ background: own ? "var(--ice)" : "var(--page)", borderRadius: 12, padding: 14, gap: 4 }}>
              <div className="kicker">{l}</div>
              <div style={{ fontSize: 14, lineHeight: 1.5 }}>{t}</div>
            </div>
          ))}
        </div>
        <div className="muted" style={{ fontSize: 12 }}>Outcomes are things to measure, not promised results. Polish use cases are illustrative archetypes. Summarised from Salesforce&apos;s official announcements, Sept–Dec 2026.</div>
      </div>

      <div className="card stack">
        <h2 className="h2">FULL CIRCLE and Claudeforce</h2>
        <p className="body">Salesforce in Claude became generally available on 15 December 2026, bringing live Salesforce data and sales skills into Claude under the customer&apos;s existing permissions. FULL CIRCLE independently practises the same way of working, with people directing, AI doing the legwork and governance built in, on public and approved information only.</p>
        <div className="table-wrap">
          <table style={{ minWidth: 560 }}>
            <thead><tr><th>Theme</th><th>Salesforce in Claude (official)</th><th>In FULL CIRCLE (independent)</th></tr></thead>
            <tbody>
              {claudeforceRows.map((r) => (
                <tr key={r.a}><td style={{ fontWeight: 700, color: "var(--navy)" }}>{r.a}</td><td>{r.b}</td><td>{r.c}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="note">{DISCLAIMER}</div>
        <div className="muted" style={{ fontSize: 12 }}>
          Sources: <a href="https://www.salesforce.com/news/stories/salesforce-in-claude-ga-announcement/" target="_blank" rel="noopener noreferrer">Salesforce in Claude GA, 15 Dec 2026</a> ·{" "}
          <a href="https://www.salesforce.com/claudeforce/" target="_blank" rel="noopener noreferrer">Claudeforce</a> ·{" "}
          <a href="https://www.salesforce.com/ap/news/press-releases/2026/09/16/sg-salesforce-unveils-aiforce-bringing-the-full-power-of-its-platform-to-any-interface/" target="_blank" rel="noopener noreferrer">AIforce, 16 Sep 2026</a> ·{" "}
          <a href="https://www.salesforce.com/news/stories/agentforce-job-ready-ai-agents/" target="_blank" rel="noopener noreferrer">Job-ready agents, 11 Sep 2026</a>
        </div>
      </div>

      <div className="row" style={{ gap: 12, alignItems: "stretch" }}>
        <div className="dark stack" style={{ flex: "1 1 300px", minWidth: 0, gap: 10 }}>
          <h2 style={{ fontSize: 18 }}>Questions I&apos;m exploring</h2>
          {exploringQuestions.map((q) => (
            <div key={q} style={{ fontSize: 14, lineHeight: 1.5, color: "var(--on-navy)", display: "flex", gap: 8 }}><span aria-hidden="true" style={{ color: "var(--sky)", fontWeight: 800 }}>?</span><span>{q}</span></div>
          ))}
        </div>
        <div className="card stack" style={{ flex: "1 1 300px", minWidth: 0, gap: 10 }}>
          <h2 style={{ fontSize: 18 }}>How I&apos;m learning</h2>
          {learningItems.map((l) => (
            <div key={l} className="body" style={{ display: "flex", gap: 8 }}><span aria-hidden="true" style={{ color: "var(--blue)", fontWeight: 800 }}>·</span><span>{l}</span></div>
          ))}
        </div>
      </div>
    </section>
  );
}
