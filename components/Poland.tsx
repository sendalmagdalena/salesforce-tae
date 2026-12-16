"use client";

import { useState } from "react";
import { segments, qualificationSteps, motions, meddpiccElements, meddpiccActions } from "@/content";
import { DEFAULT_INPUTS, simulate, formatEur, type SimInputs } from "@/lib/simulator";
import { DEFAULT_STATUSES, assess, type Status } from "@/lib/meddpicc";

const SUBS = [
  { id: "seg", label: "Segments" },
  { id: "plan", label: "Territory plan" },
  { id: "sim", label: "Pipeline simulator" },
  { id: "med", label: "MEDDPICC workspace" },
] as const;

export default function Poland() {
  const [sub, setSub] = useState<(typeof SUBS)[number]["id"]>("seg");
  return (
    <section className="stack" style={{ gap: 16 }} aria-labelledby="pl-title">
      <div>
        <h1 id="pl-title" className="page-title">My approach to owning the Polish patch</h1>
        <p className="lead">A forward-looking plan for how I would prioritise and run a Polish territory at Salesforce. My past selling into Poland is covered in Journey and Role Fit.</p>
      </div>
      <div role="tablist" aria-label="Territory views" className="row" style={{ gap: 8 }}>
        {SUBS.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={sub === s.id}
            onClick={() => setSub(s.id)}
            className="btn"
            style={{ borderColor: "var(--blue)", background: sub === s.id ? "var(--blue)" : "var(--white)", color: sub === s.id ? "var(--white)" : "var(--navy)", padding: "0 16px" }}
          >
            {s.label}
          </button>
        ))}
      </div>
      {sub === "seg" && <Segments />}
      {sub === "plan" && <Plan />}
      {sub === "sim" && <Simulator />}
      {sub === "med" && <Meddpicc />}
    </section>
  );
}

function Segments() {
  return (
    <div className="stack">
      <div className="card row" style={{ alignItems: "center", gap: 20, padding: 20 }}>
        <div className="stack-sm" style={{ flex: "1 1 200px", gap: 2 }}>
          <div style={{ fontSize: 40, fontWeight: 800, lineHeight: 1 }}>8.4%</div>
          <div className="body" style={{ fontSize: 13 }}>of enterprises in Poland used at least one AI technology in 2025, against 20.0% across the EU (Poland: 5.9% in 2024)</div>
        </div>
        <div className="stack-sm" style={{ flex: "2 1 320px", minWidth: 0, gap: 8 }}>
          <div className="row" style={{ gap: 8 }}>
            <span className="tag tag-solid">Verified public information</span>
            <span className="tag tag-dashed">Sales hypothesis</span>
          </div>
          <div className="muted" style={{ fontSize: 12 }}>
            <strong style={{ color: "var(--navy)" }}>Fact.</strong> Source:{" "}
            <a href="https://ec.europa.eu/eurostat/web/products-eurostat-news/w/ddn-20251211-2" target="_blank" rel="noopener noreferrer">Eurostat news release</a>, published 11 Dec 2025, from the 2025 EU survey on ICT usage and e-commerce in enterprises. Population: enterprises with at least 10 employees and self-employed persons.
          </div>
          <div style={{ fontSize: 14, lineHeight: 1.55 }}>
            <strong>Hypothesis.</strong> The gap may point to whitespace. It is not evidence of buying intent, budget or readiness for Salesforce products: each account has to be investigated and qualified.
          </div>
        </div>
      </div>

      <div className="card stack" style={{ padding: 20 }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>From market fact to qualified opportunity</div>
        <div className="grid" style={{ ["--min" as string]: "190px", gap: 10 }}>
          {qualificationSteps.map((q) => (
            <div key={q.n} className="stack-sm" style={{ background: "var(--page)", borderRadius: 12, padding: 14 }}>
              <div className="row" style={{ gap: 8, alignItems: "center" }}>
                <span aria-hidden="true" style={{ width: 26, height: 26, borderRadius: 13, background: "var(--navy)", color: "#fff", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{q.n}</span>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{q.t}</span>
              </div>
              <div className="body" style={{ fontSize: 13 }}>{q.d}</div>
              <span className="tag" style={{ padding: "2px 8px" }}>{q.tag}</span>
            </div>
          ))}
        </div>
        <div className="muted">Only after step 4 does an account count as pipeline.</div>
      </div>

      <div className="grid">
        {segments.map((s) => (
          <div key={s.n} className="card stack-sm" style={{ padding: 20, gap: 8 }}>
            <div className="kicker">Archetype {s.n}</div>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{s.name}</div>
            <div className="body" style={{ fontSize: 13 }}><strong style={{ color: "var(--navy)" }}>Likely priorities:</strong> {s.pri}</div>
            <div className="body" style={{ fontSize: 13 }}><strong style={{ color: "var(--navy)" }}>Entry play:</strong> {s.play}</div>
            <div className="body" style={{ fontSize: 13 }}><strong style={{ color: "var(--navy)" }}>Tier rule:</strong> {s.tier}</div>
            <span className="tag tag-dashed">Sales hypothesis</span>
          </div>
        ))}
      </div>

      <div className="card stack" style={{ padding: 18, gap: 10 }}>
        <div style={{ fontSize: 14, fontWeight: 700 }}>How any future named account will be labelled</div>
        <div className="row" style={{ gap: 8 }}>
          <span className="tag tag-solid" style={{ fontSize: 12 }}>Verified public information</span>
          <span className="tag" style={{ fontSize: 12, background: "var(--blue)", color: "#fff", borderColor: "var(--blue)" }}>Observable growth signal</span>
          <span className="tag" style={{ fontSize: 12, background: "var(--ice)" }}>Potential commercial trigger</span>
          <span className="tag tag-dashed" style={{ fontSize: 12 }}>Sales hypothesis</span>
          <span className="tag" style={{ fontSize: 12, border: "2px solid var(--navy)" }}>Confirmed intent (independently evidenced)</span>
        </div>
        <div className="muted">Archetypes only for now. Named companies may be added later, only with Magdalena&apos;s explicit approval.</div>
      </div>
    </div>
  );
}

function Plan() {
  return (
    <div className="stack">
      <div className="grid">
        {motions.map((m) => (
          <div key={m.t} className="card stack-sm" style={{ padding: 18 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{m.t}</div>
            <div className="body" style={{ fontSize: 13 }}>{m.d}</div>
          </div>
        ))}
      </div>
      <div className="dark stack" style={{ padding: 20 }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>Weekly operating rhythm</div>
        <div className="grid" style={{ ["--min" as string]: "180px", fontSize: 13, color: "var(--on-navy)" }}>
          {[
            ["Monday", "Pipeline and forecast review, MEDDPICC gaps per deal"],
            ["Daily blocks", "Tier A outreach with BDR alignment"],
            ["Weekly", "Account team orchestration: SE, BDR, Customer Success and partners on shared accounts"],
            ["Monthly", "Re-tier accounts on new triggers; events calendar"],
          ].map(([t, d]) => (
            <div key={t}><strong style={{ color: "#fff" }}>{t}</strong><br />{d}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

const SLIDERS: { key: keyof SimInputs; label: string; min: number; max: number; step: number; fmt: (v: number) => string }[] = [
  { key: "quota", label: "Annual ACV quota", min: 200000, max: 1500000, step: 50000, fmt: formatEur },
  { key: "netNewSharePct", label: "Net-new logo share of ACV quota", min: 0, max: 100, step: 5, fmt: (v) => `${v}%` },
  { key: "netNewDeal", label: "Average net-new deal (ACV)", min: 5000, max: 150000, step: 5000, fmt: formatEur },
  { key: "expansionDeal", label: "Average expansion deal (ACV)", min: 5000, max: 150000, step: 5000, fmt: formatEur },
  { key: "netNewWinPct", label: "Net-new win rate", min: 5, max: 60, step: 1, fmt: (v) => `${v}%` },
  { key: "expansionWinPct", label: "Expansion win rate", min: 5, max: 80, step: 1, fmt: (v) => `${v}%` },
  { key: "coverage", label: "Pipeline coverage target", min: 1, max: 6, step: 0.5, fmt: (v) => `${v}×` },
];

function Simulator() {
  const [inp, setInp] = useState<SimInputs>(DEFAULT_INPUTS);
  const r = simulate(inp);
  const short = r.gap > 0;
  const kpis = [
    { l: "Deals to close", v: String(r.totalDeals), f: "ACV ÷ average deal size, per motion" },
    { l: "Qualified opportunities", v: String(r.totalQualified), f: "Deals to close ÷ win rate, per motion" },
    { l: "Pipe at target coverage", v: formatEur(r.pipeAtTarget), f: "Quota × coverage target" },
    { l: "Coverage these win rates need", v: `${r.impliedCoverage.toFixed(1)}×`, f: "Σ (motion ACV ÷ win rate) ÷ quota" },
  ];
  return (
    <div className="stack">
      <div className="note"><strong>Illustrative planning assumptions.</strong> Every default is invented for demonstration. Not Salesforce targets, systems or data.</div>
      <div className="row">
        <div className="card stack" style={{ flex: "1 1 280px", minWidth: 0, gap: 14, padding: 20 }}>
          {SLIDERS.map((s) => (
            <label key={s.key} style={{ display: "flex", flexDirection: "column", fontSize: 13, color: "var(--text-2)" }}>
              <span style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span>{s.label}</span>
                <strong style={{ color: "var(--navy)" }}>{s.fmt(inp[s.key])}</strong>
              </span>
              <input type="range" min={s.min} max={s.max} step={s.step} value={inp[s.key]} onChange={(e) => setInp({ ...inp, [s.key]: Number(e.target.value) })} />
            </label>
          ))}
          <button className="btn btn-outline" onClick={() => setInp(DEFAULT_INPUTS)} style={{ alignSelf: "flex-start" }}>Reset assumptions</button>
        </div>
        <div className="stack" style={{ flex: "2 1 340px", minWidth: 0 }}>
          <div className="grid" style={{ ["--min" as string]: "200px", gap: 10 }}>
            {kpis.map((k) => (
              <div key={k.l} className="card stack-sm" style={{ padding: 16, gap: 4 }}>
                <div className="muted" style={{ fontSize: 12, fontWeight: 600 }}>{k.l}</div>
                <div style={{ fontSize: 24, fontWeight: 800 }}>{k.v}</div>
                <div className="muted" style={{ fontSize: 12, lineHeight: 1.4 }}>{k.f}</div>
              </div>
            ))}
          </div>
          <div className={`status ${short ? "status-warn" : "status-ok"}`} role="status">
            <strong>{short ? "Pipeline gap." : "Coverage is sufficient."}</strong>{" "}
            {short
              ? `At these win rates the target coverage leaves ${formatEur(r.gap)} of qualified pipeline unplanned. Raise coverage to ${r.impliedCoverage.toFixed(1)}× or improve win rates.`
              : `The target gives ${formatEur(-r.gap)} of headroom above what these win rates require.`}
          </div>
          <div className="card stack" style={{ padding: 16, gap: 8 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Quarterly execution (even split assumed)</div>
            <div className="table-wrap">
              <table style={{ minWidth: 420 }}>
                <thead><tr><th>Per quarter</th><th>Net-new logos</th><th>Installed base</th><th>Total</th></tr></thead>
                <tbody>
                  <tr><td>Qualified opportunities to create</td><td>{r.quarterly.netNewQualified}</td><td>{r.quarterly.expansionQualified}</td><td><strong>{r.quarterly.totalQualified}</strong></td></tr>
                  <tr><td>Deals to close</td><td>{r.quarterly.netNewDeals}</td><td>{r.quarterly.expansionDeals}</td><td><strong>{r.quarterly.totalDeals}</strong></td></tr>
                  <tr><td>ACV to book</td><td>{formatEur(r.quarterly.netNewAcv)}</td><td>{formatEur(r.quarterly.expansionAcv)}</td><td><strong>{formatEur(r.quarterly.totalAcv)}</strong></td></tr>
                </tbody>
              </table>
            </div>
            <div className="muted" style={{ fontSize: 12 }}>Win rate = deals won ÷ qualified opportunities that reached a decision (won or lost). Deals are rounded up, so booked ACV can slightly exceed quota.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

const STATUS_LABEL: Record<Status, string> = { c: "Confirmed", p: "Partial", g: "Gap" };

function Meddpicc() {
  const [st, setSt] = useState<Record<string, Status>>(DEFAULT_STATUSES);
  const keys = meddpiccElements.map((e) => e[0]);
  const a = assess(st, keys);
  const labelOf = (k: string) => meddpiccElements.find((e) => e[0] === k)?.[1] ?? k;
  return (
    <div className="stack">
      <div className="note"><strong>Fictional deal:</strong> a mid-size Polish online retailer exploring an AI service agent pilot for seasonal peaks. Click a status to see how the qualification and next steps change.</div>
      <div className="row">
        <div className="card" style={{ flex: "3 1 380px", minWidth: 0, padding: 10, display: "flex", flexDirection: "column", gap: 4 }}>
          {meddpiccElements.map(([k, label, note]) => (
            <div key={k} role="group" aria-label={label} className="row" style={{ padding: 10, gap: 10, alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--line-soft)" }}>
              <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{label}</div>
                <div className="body" style={{ fontSize: 13, lineHeight: 1.45 }}>{note}</div>
              </div>
              <div style={{ display: "flex", gap: 4 }}>
                {(["c", "p", "g"] as Status[]).map((v) => {
                  const on = st[k] === v;
                  const bg = on ? (v === "c" ? "var(--navy)" : v === "p" ? "var(--blue)" : "var(--ice)") : "var(--white)";
                  const fg = on && v !== "g" ? "var(--white)" : "var(--navy)";
                  return (
                    <button
                      key={v}
                      aria-pressed={on}
                      onClick={() => setSt({ ...st, [k]: v })}
                      style={{ minHeight: 36, padding: "0 10px", borderRadius: 8, border: `1px ${v === "g" ? "dashed" : "solid"} ${v === "c" ? "var(--navy)" : "var(--blue)"}`, background: bg, color: fg, fontSize: 12, fontWeight: 600 }}
                    >
                      {STATUS_LABEL[v]}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="stack" style={{ flex: "2 1 260px", minWidth: 0 }}>
          <div className="dark stack-sm" aria-live="polite">
            <div className="kicker" style={{ color: "var(--sky)" }}>Qualification</div>
            <div style={{ fontSize: 30, fontWeight: 800 }}>{a.confirmed} of 8 confirmed</div>
            <div style={{ fontSize: 14, color: "var(--on-navy)" }}>{a.health}</div>
            <div style={{ fontSize: 13, color: "var(--on-navy-2)", marginTop: 6 }}>Forecast category: <strong style={{ color: "#fff" }}>{a.category}</strong></div>
          </div>
          <div className="card stack-sm" style={{ padding: 18, gap: 8 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Next actions</div>
            {a.nextKeys.length === 0 ? (
              <div className="body" style={{ fontSize: 13 }}><strong style={{ color: "var(--navy)" }}>All confirmed:</strong> Keep the mutual action plan current and re-check each element at every stage change.</div>
            ) : (
              a.nextKeys.map((k) => (
                <div key={k} className="body" style={{ fontSize: 13 }}><strong style={{ color: "var(--navy)" }}>{labelOf(k)}:</strong> {meddpiccActions[k]}</div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
