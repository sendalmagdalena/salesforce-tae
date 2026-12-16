"use client";

import { useState } from "react";
import { stages, BEFORE_SALESFORCE, QUOTA_SEGMENTS } from "@/content";

const TONE: Record<string, string> = { blue: "#0176D3", sky: "#00A1E0", navy: "#032D60" };

export function QuotaBar() {
  const total = QUOTA_SEGMENTS.reduce((t, s) => t + s.months, 0);
  return (
    <div className="card stack" style={{ padding: 18 }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <div style={{ fontSize: 15, fontWeight: 700 }}>About 9.5 years carrying quota, 2017–now</div>
        <div className="muted" style={{ fontSize: 12 }}>Years of quota-carrying experience, not quota attainment</div>
      </div>
      <div
        style={{ display: "flex", gap: 3, height: 40 }}
        role="img"
        aria-label={QUOTA_SEGMENTS.map((s) => `${s.label}: ${s.where}`).join("; ")}
      >
        {QUOTA_SEGMENTS.map((s, i) => (
          <div
            key={s.label}
            style={{
              flex: `${s.months} 1 0`,
              background: TONE[s.tone],
              borderRadius: i === 0 ? "8px 0 0 8px" : i === QUOTA_SEGMENTS.length - 1 ? "0 8px 8px 0" : 0,
            }}
            title={`${s.label} · ${s.where} · ${Math.round((s.months / total) * 100)}%`}
          />
        ))}
      </div>
      <div className="grid" style={{ ["--min" as string]: "170px", gap: "8px 16px", fontSize: 12, color: "var(--text-2)" }}>
        {QUOTA_SEGMENTS.map((s) => (
          <div key={s.label}>
            <span aria-hidden="true" style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: TONE[s.tone], marginRight: 6 }} />
            <strong style={{ color: "var(--navy)" }}>{s.label}</strong>
            <br />
            {s.where}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Journey() {
  const [i, setI] = useState(0);
  const s = stages[i];
  return (
    <section className="stack" style={{ gap: 16 }} aria-labelledby="journey-title">
      <div>
        <h1 id="journey-title" className="page-title">Journey</h1>
        <p className="lead">How each role added a capability. Select a stage.</p>
      </div>
      <QuotaBar />
      <div className="grid" style={{ ["--min" as string]: "max(150px, calc((100% - 24px) / 3))", gap: 10 }}>
        {stages.map((st, idx) => {
          const on = idx === i;
          const last = idx === stages.length - 1;
          return (
            <button
              key={st.years + st.org}
              onClick={() => setI(idx)}
              aria-pressed={on}
              style={{
                minHeight: 44, textAlign: "left", padding: 14, borderRadius: 14,
                border: `2px ${last ? "dashed" : "solid"} ${on ? "#032D60" : last ? "#0176D3" : "#D4E4F4"}`,
                background: on ? "#032D60" : "#FFFFFF", color: on ? "#FFFFFF" : "#032D60",
                display: "flex", flexDirection: "column", gap: 4,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 700, opacity: 0.85 }}>{st.years}</span>
              <span style={{ fontSize: 16, fontWeight: 700 }}>{st.org}</span>
              <span style={{ fontSize: 12 }}>{st.kind}</span>
            </button>
          );
        })}
      </div>
      <div className="card stack" style={{ gap: 10 }} aria-live="polite">
        <div className="row" style={{ gap: 10, alignItems: "center" }}>
          <span className="pill pill-demonstrated" style={{ border: 0 }}>{s.kind}</span>
          <span className="muted">{s.years}</span>
          {s.value && <span className="tag">Salesforce value: {s.value}</span>}
        </div>
        <h2 style={{ fontSize: 22 }}>{s.org} · {s.role}</h2>
        <p className="body" style={{ fontSize: 15 }}>{s.text}</p>
        <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>What it added</div>
        <div className="body">{s.added}</div>
      </div>
      <p className="muted" style={{ lineHeight: 1.5 }}>
        <strong style={{ color: "var(--navy)" }}>Before Salesforce:</strong> {BEFORE_SALESFORCE}
      </p>
    </section>
  );
}
