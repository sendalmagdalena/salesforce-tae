import { QuotaBar } from "./Journey";

/**
 * Proof shows experience by type of ownership. Commercial metrics and anonymised deal stories
 * appear here only once Magdalena approves them; until then nothing is shown (no empty charts, no placeholders).
 */
export default function Proof() {
  const cards = [
    ["Prospecting foundations", "Salesforce · 2014–2017", "Outbound prospecting, whitespace, qualified opportunities for field sales."],
    ["Direct AE ownership", "Dropbox · Zendesk", "Almost six years, quota-carrying: Dropbox 2017–18; Zendesk 2018–21 in velocity sales; Zendesk 2024–now in strategic, complex sales. Net-new logos and installed base expansion."],
    ["Quota-carrying partner sales", "Zendesk · 2021–2024", "Three and a half years with an individual quota: partner-sourced acquisition and expansion, regional go-to-market with AEs."],
  ];
  return (
    <section className="stack" style={{ gap: 16 }} aria-labelledby="proof-title">
      <div>
        <h1 id="proof-title" className="page-title">Proof</h1>
        <p className="lead">Experience by type of ownership.</p>
      </div>
      <div className="grid" style={{ ["--min" as string]: "220px" }}>
        {cards.map(([k, t, d]) => (
          <div key={k} className="card stack-sm" style={{ padding: 20 }}>
            <div className="kicker">{k}</div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{t}</div>
            <div className="body" style={{ fontSize: 13 }}>{d}</div>
          </div>
        ))}
      </div>
      <QuotaBar />
    </section>
  );
}
