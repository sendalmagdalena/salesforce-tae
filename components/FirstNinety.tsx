import { ninetyDayPlan } from "@/content";

export default function FirstNinety() {
  return (
    <section className="stack" style={{ gap: 16 }} aria-labelledby="ninety-title">
      <div>
        <h1 id="ninety-title" className="page-title">First 90 Days</h1>
        <p className="lead">A proposed plan. Revenue and pipeline targets come from the real territory, not from me in advance.</p>
      </div>
      <div className="grid">
        {ninetyDayPlan.map((p) => (
          <div key={p.days} className="card stack" style={{ padding: 20, gap: 10 }}>
            <div className="kicker">{p.days}</div>
            <h2 style={{ fontSize: 18 }}>{p.t}</h2>
            <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6 }}>
              {p.items.map((it) => <li key={it} className="body" style={{ fontSize: 13 }}>{it}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
