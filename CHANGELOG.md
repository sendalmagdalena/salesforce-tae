# Changelog

## 0.5.0 — 16 Dec 2026 (Phase 3 production build)

- Implemented the approved prototype 0.4.1 as a Next.js 16 / TypeScript site: seven tabs, pipe generation simulator, MEDDPICC workspace, Agentic Era capability map, Claudeforce section and disclaimer.
- Content extracted directly from the approved prototype into `content/portfolio.json`.
- "Ask about Magdalena" assistant: Claude Sonnet 5.5 by default (Haiku 5.5 by environment variable), thinking off, effort medium, output ceiling 1,500 tokens. Full-request token counting, atomic worst-case reservations, per-visitor limits, no automatic retries, only complete answers shown, prepared EN/PL fallback answers.
- Protected evaluation page with server-side sign-in and a separate $5 budget, off by default.
- Privacy headers and metadata, robots.txt allowing crawling, no sitemap, self-hosted fonts, no analytics.
- 55 automated tests (mocked), GitHub Actions CI.
- Implementation note: the fallback token estimate (used only if Anthropic's free counting endpoint is unavailable) is characters ÷ 3 rather than ÷ 2. At ÷ 2 the approved instructions alone would estimate at about 9,700 tokens, and every question would be refused during a counting outage.
