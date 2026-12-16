"use client";

import { useCallback, useEffect, useState } from "react";
import Home from "./Home";
import Journey from "./Journey";
import RoleFit from "./RoleFit";
import Poland from "./Poland";
import AgenticEra from "./AgenticEra";
import Proof from "./Proof";
import FirstNinety from "./FirstNinety";
import Assistant from "./Assistant";
import LetsConnect, { HANDOFF_COPY, HandoffInvite } from "./LetsConnect";
import { SessionProvider, useSession } from "./Session";
import { DISCLAIMER } from "@/content";

export const TABS = [
  { id: "home", label: "Home" },
  { id: "journey", label: "Journey" },
  { id: "role-fit", label: "Role Fit" },
  { id: "poland", label: "Poland Territory" },
  { id: "agentic-era", label: "The Agentic Era" },
  { id: "proof", label: "Proof" },
  { id: "first-90-days", label: "First 90 Days" },
  { id: "lets-connect", label: "Let's Connect" },
] as const;
export type TabId = (typeof TABS)[number]["id"];

const isTab = (v: string): v is TabId => TABS.some((t) => t.id === v);

export default function Portfolio() {
  const [tab, setTab] = useState<TabId>("home");

  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if (isTab(h)) setTab(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const go = useCallback((id: TabId) => {
    setTab(id);
    if (window.location.hash.slice(1) !== id) history.replaceState(null, "", id === "home" ? window.location.pathname : `#${id}`);
    document.getElementById("main")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);

  const goTo = useCallback((id: string) => {
    if (isTab(id)) go(id);
  }, [go]);

  return (
    <SessionProvider goTo={goTo}>
      <Page tab={tab} go={go} />
    </SessionProvider>
  );
}

function Page({ tab, go }: { tab: TabId; go: (id: TabId) => void }) {
  const { lang } = useSession();
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
              <circle cx="15" cy="15" r="12" fill="none" stroke="#00A1E0" strokeWidth="3" strokeDasharray="66 10" strokeLinecap="round" />
              <circle cx="15" cy="3" r="3" fill="#FFFFFF" />
            </svg>
            <div>FULL CIRCLE <span>| Magdalena Sendal</span></div>
          </div>
          <div className="topbar-right">
            <span className="topbar-label">Independent candidate portfolio</span>
          </div>
        </div>
      </header>

      <div className="shell">
        <nav className="nav" aria-label="Portfolio sections">
          {TABS.map((t, i) => (
            <button key={t.id} onClick={() => go(t.id)} aria-current={tab === t.id ? "page" : undefined}
              className={t.id === "lets-connect" ? "nav-connect" : undefined} lang={t.id === "lets-connect" ? lang : undefined}>
              <span className="num">0{i + 1}</span>
              {/* Section 08 follows the EN/PL choice; the approved section names stay in English. */}
              {t.id === "lets-connect" ? HANDOFF_COPY[lang].nav : t.label}
              {t.id === "lets-connect" && (
                <svg className="nav-connect-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" />
                </svg>
              )}
            </button>
          ))}
        </nav>

        <main id="main" className="main" tabIndex={-1}>
          {tab === "home" && (
            <>
              <Home go={go} />
              <HandoffInvite />
            </>
          )}
          {tab === "journey" && <Journey />}
          {tab === "role-fit" && <RoleFit />}
          {tab === "poland" && <Poland />}
          {tab === "agentic-era" && <AgenticEra />}
          {tab === "proof" && <Proof />}
          {tab === "first-90-days" && <FirstNinety />}
          {tab === "lets-connect" && <LetsConnect />}
        </main>

      </div>

      <footer className="footer">
        <div className="footer-inner">
          Independent candidate portfolio and learning project by Magdalena Sendal. Not affiliated with, endorsed by or produced by Salesforce. {DISCLAIMER} Salesforce, Agentforce, Customer 360 and related names are trademarks of Salesforce, Inc., used here only to describe the role and products.
        </div>
      </footer>

      {/* One floating assistant for the whole page: it stays mounted across all sections, so the conversation is kept. */}
      <Assistant />
    </>
  );
}
