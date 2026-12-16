import { strip, AUTHORSHIP, DISCLAIMER, HERO_NARRATIVE } from "@/content";
import type { TabId } from "./Portfolio";

export default function Home({ go }: { go: (id: TabId) => void }) {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-text">
          <div className="hero-kicker">FULL CIRCLE · TERRITORY ACCOUNT EXECUTIVE, POLAND</div>
          <h1 id="hero-title">Back to where it began. Forward into the agentic era.</h1>
          <p>{HERO_NARRATIVE}</p>
          <div className="row" style={{ gap: 12, marginTop: 4 }}>
            <button className="btn btn-light" onClick={() => go("journey")}>See my journey</button>
            <button className="btn btn-ghost-dark" onClick={() => go("poland")}>How I&apos;d run the Polish patch</button>
          </div>
        </div>
        <div className="hero-ring">
          <svg width="220" height="220" viewBox="0 0 220 220" role="img" aria-label="Career circle from Salesforce in 2014 back to Salesforce as the proposed next chapter">
            <circle cx="110" cy="110" r="88" fill="none" stroke="#0B3F7E" strokeWidth="10" />
            <circle cx="110" cy="110" r="88" fill="none" stroke="#00A1E0" strokeWidth="10" strokeDasharray="470 83" strokeLinecap="round" transform="rotate(-90 110 110)" />
            <circle cx="110" cy="22" r="9" fill="#FFFFFF" />
            <circle cx="194" cy="83" r="6" fill="#EAF5FE" />
            <circle cx="162" cy="181" r="6" fill="#EAF5FE" />
            <circle cx="58" cy="181" r="6" fill="#EAF5FE" />
            <circle cx="26" cy="83" r="6" fill="#EAF5FE" />
            <text x="110" y="104" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="800">2014</text>
            <text x="110" y="128" textAnchor="middle" fill="#B9D6F2" fontSize="12">and the next chapter</text>
          </svg>
        </div>
      </section>

      <section className="card stack" aria-labelledby="sixty">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
          <h2 id="sixty" className="h2">In 60 seconds</h2>
          <span className="muted">Every line links to evidence in the tabs</span>
        </div>
        <div className="grid" style={{ ["--min" as string]: "260px", gap: "14px 24px" }}>
          {strip.map((s) => (
            <div className="strip-item" key={s.l}>
              <div className="kicker">{s.l}</div>
              <div className="t">{s.t}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card stack" aria-labelledby="since">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
          <h2 id="since" className="h2">What has changed since 2017</h2>
          <button className="btn btn-outline" onClick={() => go("journey")}>Full journey</button>
        </div>
        <div className="grid" style={{ ["--min" as string]: "260px", gap: 16 }}>
          <div className="note stack-sm" style={{ padding: 16 }}>
            <div className="kicker">Then · 2014–2017</div>
            <div style={{ fontSize: 14 }}>I built pipe for field sales: whitespace research, outreach and qualified opportunities.</div>
          </div>
          <div className="dark stack-sm" style={{ padding: 16, borderRadius: 12 }}>
            <div className="kicker" style={{ color: "var(--sky)" }}>Now</div>
            <div style={{ fontSize: 14 }}>I own the full cycle: net-new logos, installed base expansion, partner ecosystems, account team orchestration and selling AI to customers adopting it for the first time.</div>
          </div>
        </div>
      </section>

      <section className="card stack" aria-labelledby="why">
        <h2 id="why" className="h2">Why this role</h2>
        <div className="grid" style={{ ["--min" as string]: "260px", gap: 16 }}>
          {[
            ["The Polish patch", "A market I know, in my own language, as a dedicated focus rather than one country in a region."],
            ["Direct ownership", "Owning the number and the customer relationship end to end."],
            ["Agentic transformation", "Helping Polish companies get value from humans and agents working together."],
            ["Coming back", "Returning to where I learned to prospect, with the experience to give back more than I learned."],
          ].map(([t, d]) => (
            <div className="stack-sm" key={t}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{t}</div>
              <div className="body">{d}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card row" aria-labelledby="made" style={{ alignItems: "center", gap: 20 }}>
        <div className="stack-sm" style={{ flex: "999 1 380px", minWidth: 0, gap: 8 }}>
          <h2 id="made" className="h2">How this portfolio was made</h2>
          {AUTHORSHIP.map((p) => <p className="body" key={p.slice(0, 20)}>{p}</p>)}
          <p className="muted">{DISCLAIMER}</p>
        </div>
        <button className="btn btn-primary" onClick={() => go("agentic-era")}>What I&apos;m learning</button>
      </section>
    </>
  );
}
