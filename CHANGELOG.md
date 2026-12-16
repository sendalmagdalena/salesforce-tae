# Changelog

## 0.5.2 — 16 Dec 2026 (limits and human-to-human note)

- Limits: 5 live questions per 5 minutes and 20 per day per visitor (were 3 and 10). Unchanged: 50 live questions per day across the site and the $3 daily application cap.
- Prepared answers for suggested questions are available during every limit (5-minute, visitor daily, site-wide and spend cap). They are shown without a model call and are not counted against any allowance.
- The question endpoint now says which limit applied (`temporary`, `visitor_daily` or `site_daily`) and when it resets. No configuration values are exposed.
- Limit-reached experience: Magdalena's personal note ("Let's continue the conversation, human to human.") in English and Polish, with a LinkedIn button; a status bar above the question box with the next-question time (temporary) or "tomorrow" (daily); the question box is disabled until the reset and re-enabled automatically. The note appears once per visit; later limits show a short pointer. Conversation history is kept. Focus moves to the note for keyboard and screen-reader users.
- New optional setting `CONTACT_LINKEDIN_URL`: only a LinkedIn profile address is accepted; without it the button is hidden. No email address or phone number is published.
- Assistant instructions: lead with strengths and evidence; no defensive openings; Polish market experience stated plainly, with the regional-coverage clarification only when the question is about territory scope; no Agentforce or development areas in answers about strengths or differentiation; "about 9.5 years" used consistently.
- Natural Polish business language: English sales terms kept (pipeline, prospecting, discovery, whitespace, MEDDPICC and others) and preferred phrasings for installed base, net-new logos, motions and execution.
- The selected EN/PL language is now passed to the model with each question, so answers follow the switch.
- Chat interface fully localised in Polish, including the chat title, labels and status messages.
- Unchanged: API keys, model and model settings, Upstash, privacy headers and noindex, origin checks, budget reservations, evaluation page.

## 0.5.1 — 16 Dec 2026 (floating assistant)

- "Ask about Magdalena" is now a floating chat: closed by default, opened from a blue button in the bottom-right corner, with expand, minimise and close controls. The permanent sidebar and the header button are removed, so the portfolio uses the full width.
- One assistant for the whole page: it stays available on all seven sections, and the conversation is kept when switching sections, closing or minimising (in memory only: a page reload starts a new conversation; nothing is stored in the browser).
- Conversational messages, loading indicator, automatic scrolling to the start of the newest answer, suggested questions before and after the first answer, EN/PL switch, message count on the button.
- Phones: the chat opens full screen; the button becomes a compact round icon so it covers less of the page. Extra space at the end of the page keeps the button clear of the last content and footer.
- Keyboard and screen readers: Enter/Space opens; focus moves into the chat on open and back to the button on close or minimise; Esc closes; Tab stays inside the chat on phones; labelled dialog, buttons and live announcements.
- Safe Markdown rendering for bold, paragraphs, bullet and numbered lists (`lib/markdown.ts`). Answers render as text only, never as HTML; leftover Markdown symbols are removed; punctuation, percentages, currency symbols and Polish characters are kept exactly.
- Assistant instructions: more commercially confident and evidence-led; gaps stated only when relevant, once and plainly; formatting guidance matching what the site renders. All hard limits unchanged.
- Unchanged: API routes, environment variables, Anthropic and Upstash configuration, rate limits, spending caps, evaluation page, privacy headers and noindex settings, portfolio content.

## 0.5.0 — 16 Dec 2026 (Phase 3 production build)

- Implemented the approved prototype 0.4.1 as a Next.js 16 / TypeScript site: seven tabs, pipe generation simulator, MEDDPICC workspace, Agentic Era capability map, Claudeforce section and disclaimer.
- Content extracted directly from the approved prototype into `content/portfolio.json`.
- "Ask about Magdalena" assistant: Claude Sonnet 5.5 by default (Haiku 5.5 by environment variable), thinking off, effort medium, output ceiling 1,500 tokens. Full-request token counting, atomic worst-case reservations, per-visitor limits, no automatic retries, only complete answers shown, prepared EN/PL fallback answers.
- Protected evaluation page with server-side sign-in and a separate $5 budget, off by default.
- Privacy headers and metadata, robots.txt allowing crawling, no sitemap, self-hosted fonts, no analytics.
- 55 automated tests (mocked), GitHub Actions CI.
- Implementation note: the fallback token estimate (used only if Anthropic's free counting endpoint is unavailable) is characters ÷ 3 rather than ÷ 2. At ÷ 2 the approved instructions alone would estimate at about 9,700 tokens, and every question would be refused during a counting outage.
