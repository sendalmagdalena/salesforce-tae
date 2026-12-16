# Changelog

## 0.5.4 — 16 Dec 2026 (Human Handoff: Let's Connect)

- New section 08, Let's Connect (`#lets-connect`; "Porozmawiajmy" in Polish): "Let's make it personal." / "Przejdźmy do osobistej rozmowy."
- Contact card with Magdalena's name and direct email (approved for display), shown as selectable text with a Copy email button and a temporary "Copied" confirmation. No mailto link, form, LinkedIn, CV download, booking or automatic sending. Available immediately, before the optional steps: beside them on desktop, first on mobile, and first in keyboard order.
- Optional workspace: how to continue (three intents), optional multi-select topics, "Prepare my conversation" producing an editable message in English or gender-neutral professional Polish, with Copy message. The page never says anything was sent.
- Context-aware handoff: topics are suggested from the visitor's own chat questions by deterministic, local keyword matching (English and Polish, accents ignored, at most 4, in order of first mention). Suggested topics are preselected and marked "From your chat"; the visitor can remove them one by one or clear them all, and removed topics are not added back. The message contains topic lines only, never the questions.
- Progress strip: AI Discovery → Human Handoff → Personal Connection, with the first two marked optional.
- Entry points: section 08 in the navigation, an invitation at the end of the Home page, "Continue with Magdalena" at the bottom of the chat, and the same action in the limit-reached note (replacing the LinkedIn button).
- Works without the AI service: the section is part of the page and makes no API calls, so it is available when the assistant is off, the API is down, or any limit or the spending cap is reached.
- Privacy: workspace state and the visitor's questions are kept in memory for the page session only; nothing is stored, sent or shared. The assistant now points contact questions to Let's Connect and never writes out contact details.
- Removed: the LinkedIn button and `lib/contact.ts`; the `CONTACT_LINKEDIN_URL` setting is no longer used.
- Unchanged: model and API configuration, Redis, rate limits, spending caps, history safeguards, security headers, noindex directives, portfolio content, evaluation page.

## 0.5.3 — 16 Dec 2026 (fix: follow-up questions refused after a long answer; answer length)

- Root cause: the server accepts at most 2,000 characters per earlier message in the conversation history, but the model may write up to 1,500 tokens (several thousand characters). The chat sent every complete answer back as history, so after any answer over 2,000 characters the next question was refused with HTTP 400 (`invalid_history`) before any model call, and every later question in that visit failed the same way, because the history never changed.
- Fix: the chat now keeps answers in full on screen but sends a shortened copy as history (at most 2,000 characters per answer, cut at a word boundary, ending with "…"; questions at most 500; the last 8 turns). The history limits are shared by the chat and the server (`lib/history.ts`), so they cannot drift apart again.
- Safety net: if the server ever refuses the history, the chat clears it and asks the visitor to ask again. Nothing is resent automatically.
- Logging: refused requests are now logged as one line with the reason and the request's shape only (character counts and number of turns), never the question, history, IP address or header values.
- Answer length matched to the question: simple questions 50–100 words, standard recruiter questions 80–150, complex commercial or territory strategy questions up to 200–250 where necessary. Answers lead with the answer and its evidence, do not retell the career history each time or repeat facts already given in the conversation, and never trade factual accuracy or meaningful commercial evidence for brevity.
- No unsupported competitive claims: the assistant may say she leads complex, competitive, multi-stakeholder sales cycles (approved evidence) but never that she sold against, competed with or displaced Salesforce or any other named vendor, never names competitors and never compares vendors.
- Instruction wording tightened so the instructions stay inside the size guard that keeps room for history within the 10,000-token input cap (about 23,700 characters).
- Unchanged: all server validation limits, the 10,000-token input cap, the 1,500-token output limit, spending caps, rate limits, origin checks and privacy settings.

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
