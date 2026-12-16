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
import { DISCLAIMER } from "@/content";

export const TABS = [
  { id: "home", label: "Home" },
  { id: "journey", label: "Journey" },
  { id: "role-fit", label: "Role Fit" },
  { id: "poland", label: "Poland Territory" },
  { id: "agentic-era", label: "The Agentic Era" },
  { id: "proof", label: "Proof" },
  { id: "first-90-days", label: "First 90 Days" },
] as const;
export type TabId = (typeof TABS)[number]["id"];

const isTab = (v: string): v is TabId => TABS.some((t) => t.id === v);

export default function Portfolio() {
  const [tab, setTab] = useState<TabId>("home");
  const [askOpen, setAskOpen] = useState(true);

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
            <button className="btn btn-primary" onClick={() => setAskOpen((o) => !o)} aria-expanded={askOpen} aria-controls="assistant">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z" />
              </svg>
              {askOpen ? "Hide assistant" : "Ask about Magdalena"}
            </button>
          </div>
        </div>
      </header>

      <div className="shell">
        <nav className="nav" aria-label="Portfolio sections">
          {TABS.map((t, i) => (
            <button key={t.id} onClick={() => go(t.id)} aria-current={tab === t.id ? "page" : undefined}>
              <span className="num">0{i + 1}</span>
              {t.label}
            </button>
          ))}
        </nav>

        <main id="main" className="main" tabIndex={-1}>
          {tab === "home" && <Home go={go} />}
          {tab === "journey" && <Journey />}
          {tab === "role-fit" && <RoleFit />}
          {tab === "poland" && <Poland />}
          {tab === "agentic-era" && <AgenticEra />}
          {tab === "proof" && <Proof />}
          {tab === "first-90-days" && <FirstNinety />}
        </main>

        {askOpen && (
          <aside id="assistant" className="aside" aria-label="Ask about Magdalena, AI portfolio assistant">
            <Assistant />
          </aside>
        )}
      </div>

      <footer className="footer">
        <div className="footer-inner">
          Independent candidate portfolio and learning project by Magdalena Sendal. Not affiliated with, endorsed by or produced by Salesforce. {DISCLAIMER} Salesforce, Agentforce, Customer 360 and related names are trademarks of Salesforce, Inc., used here only to describe the role and products.
        </div>
      </footer>
    </>
  );
}
