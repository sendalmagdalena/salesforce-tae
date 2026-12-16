"use client";

import { useMemo, useState } from "react";
import { requirementGroups } from "@/content";

const pillClass = (c: string) =>
  c === "Exceeds requirement" ? "pill pill-exceeds" : c === "Demonstrated" ? "pill pill-demonstrated" : "pill pill-developing";

export default function RoleFit() {
  const flat = useMemo(() => requirementGroups.flatMap((g) => g.rows), []);
  const [sel, setSel] = useState(0);
  const [req, cls, ev, lim] = flat[sel];
  let idx = -1;
  return (
    <section className="stack" style={{ gap: 16 }} aria-labelledby="fit-title">
      <div>
        <h1 id="fit-title" className="page-title">Role Fit</h1>
        <p className="lead">Every requirement in Salesforce JR370360, each with evidence from my CV and its limits. No scores.</p>
      </div>
      <div className="row">
        <div className="card" style={{ flex: "3 1 340px", minWidth: 0, padding: 8, display: "flex", flexDirection: "column", gap: 2 }}>
          {requirementGroups.map((g) => (
            <div key={g.g} role="group" aria-label={g.g} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: "var(--text-3)", padding: "10px 12px 4px" }}>{g.g}</div>
              {g.rows.map((r) => {
                idx += 1;
                const i = idx;
                const on = i === sel;
                return (
                  <button
                    key={r[0]}
                    onClick={() => setSel(i)}
                    aria-pressed={on}
                    style={{
                      minHeight: 44, textAlign: "left", padding: "8px 12px", borderRadius: 10, border: 0,
                      background: on ? "var(--ice)" : "transparent", color: "var(--navy)",
                      display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, fontSize: 14, fontWeight: 500,
                    }}
                  >
                    <span>{r[0]}</span>
                    <span className={pillClass(r[1])}>{r[1]}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="card stack" style={{ flex: "2 1 260px", minWidth: 0, position: "sticky", top: 16 }} aria-live="polite">
          <div className="kicker">Evidence</div>
          <h2 style={{ fontSize: 20 }}>{req}</h2>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{cls}</div>
          <p className="body">{ev}</p>
          <div className="note">
            <strong>Limits of this claim</strong> <span className="tag" style={{ fontSize: 11, padding: "1px 7px" }}>Trust</span>
            <br />
            {lim}
          </div>
        </div>
      </div>
    </section>
  );
}
