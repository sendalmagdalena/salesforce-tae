"use client";

import { useEffect, useState } from "react";
import type { EvalQuestion } from "@/lib/eval/questions";

type Row = Record<string, string | number | null> & { n: number; run: number };

const COLUMNS = [
  "run", "n", "area", "lang", "model", "status", "fallbackReason", "stopReason", "latencyMs", "words",
  "countedInputTokens", "inputTokens", "cacheWriteTokens", "cacheReadTokens", "outputTokens", "thinkingTokens",
  "reservedUsd", "actualUsd", "question", "must", "mustNot", "answer",
];

const csvCell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export default function EvalClient(props: { signedIn: boolean; questions: EvalQuestion[]; models: { id: string; label: string }[]; defaultModel: string }) {
  const [signedIn, setSignedIn] = useState(props.signedIn);
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState("");
  const [model, setModel] = useState(props.models.some((m) => m.id === props.defaultModel) ? props.defaultModel : props.models[0].id);
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const [budget, setBudget] = useState<{ spentUsd: number; reservedUsd: number; capUsd: number; runs: number } | null>(null);

  const refreshBudget = () =>
    fetch("/api/eval/run", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => d && setBudget(d)).catch(() => {});
  useEffect(() => {
    if (signedIn) void refreshBudget();
  }, [signedIn]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const r = await fetch("/api/eval/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passphrase: pass }) });
    setPass("");
    if (r.ok) setSignedIn(true);
    else setMsg(r.status === 429 ? "Too many attempts. Try again in an hour." : "Sign-in failed.");
  }

  async function runAll(times: number) {
    setRunning(true);
    setMsg("");
    try {
      for (let run = 1; run <= times; run++) {
        for (let i = 0; i < props.questions.length; i++) {
          const r = await fetch("/api/eval/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ index: i, model }) });
          if (r.status === 401) { setSignedIn(false); throw new Error("Session expired. Sign in again."); }
          if (!r.ok) throw new Error(`Run stopped at question ${i + 1} (HTTP ${r.status}).`);
          const d = await r.json();
          setRows((rs) => [...rs, { ...d, run }]);
        }
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Run stopped.");
    } finally {
      setRunning(false);
      void refreshBudget();
    }
  }

  function download() {
    const csv = [COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => csvCell(r[c])).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `full-circle-eval-${model}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!signedIn) {
    return (
      <main className="shell" style={{ display: "block", maxWidth: 520 }}>
        <form className="card stack" onSubmit={signIn}>
          <h1 className="page-title">Evaluation sign-in</h1>
          <label className="field" htmlFor="pass">Passphrase</label>
          <input id="pass" className="input" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} />
          <button className="btn btn-primary" type="submit" style={{ alignSelf: "flex-start" }}>Sign in</button>
          {msg && <div className="status status-err" role="alert">{msg}</div>}
        </form>
      </main>
    );
  }

  const done = rows.filter((r) => r.model === model);
  const total = done.reduce((t, r) => t + Number(r.actualUsd || 0), 0);
  return (
    <main className="shell" style={{ display: "block" }}>
      <div className="stack">
        <h1 className="page-title">Live model evaluation</h1>
        <p className="lead">25 identical questions per run. Results stay in this browser until you download them. Not linked from the site; removed before launch.</p>
        {budget && (
          <div className="note">Evaluation budget: ${budget.spentUsd.toFixed(4)} spent, ${budget.reservedUsd.toFixed(4)} reserved, of ${budget.capUsd.toFixed(2)} · {budget.runs} questions run so far</div>
        )}
        <div className="row" style={{ alignItems: "center" }}>
          <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            Model
            <select className="input" value={model} onChange={(e) => setModel(e.target.value)} disabled={running}>
              {props.models.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
          <button className="btn btn-primary" onClick={() => runAll(1)} disabled={running}>Run 25 questions</button>
          <button className="btn btn-outline" onClick={() => runAll(2)} disabled={running}>Run twice (50)</button>
          <button className="btn btn-outline" onClick={download} disabled={!rows.length || running}>Download CSV</button>
        </div>
        {running && <div className="status status-warn" role="status">Running… {rows.length} answers so far. Keep this tab open.</div>}
        {msg && <div className="status status-err" role="alert">{msg}</div>}
        <div className="muted">This model, this session: {done.length} answers, actual cost ${total.toFixed(4)}.</div>
        <div className="table-wrap card" style={{ padding: 0 }}>
          <table>
            <thead><tr><th>Run</th><th>#</th><th>Model</th><th>Status</th><th>Stop</th><th>Words</th><th>Out tok.</th><th>Thinking</th><th>Latency</th><th>Cost</th><th>Answer</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.run}</td><td>{r.n}</td><td>{r.model}</td><td>{r.status}{r.fallbackReason ? ` (${r.fallbackReason})` : ""}</td>
                  <td>{r.stopReason}</td><td>{r.words}</td><td>{r.outputTokens}</td><td>{r.thinkingTokens}</td>
                  <td>{r.latencyMs != null ? `${(Number(r.latencyMs) / 1000).toFixed(1)}s` : ""}</td>
                  <td>{r.actualUsd != null ? `$${Number(r.actualUsd).toFixed(4)}` : ""}</td>
                  <td style={{ minWidth: 320, whiteSpace: "pre-wrap" }}><strong>{r.question}</strong><br />{r.answer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
