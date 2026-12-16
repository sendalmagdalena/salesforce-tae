# Test register (v0.5.3)

Status ladder: Proposed → Approved → Implemented → **Tested with mocks** → Tested live → Verified in production.
Nothing below is "production-ready" until the live and production columns are complete.

| Area | What is tested | Mocked (automated) | Live (Phase 7) | Production (Phase 8) |
| --- | --- | --- | --- | --- |
| Simulator maths | Defaults, extremes, rounding, quarterly totals | ✅ `tests/simulator.test.ts` | — | — |
| MEDDPICC workspace | Scoring, forecast category, next actions | ✅ | — | — |
| Cost arithmetic | Worst case per question, actual cost from usage, reservation ≥ actual | ✅ `tests/budget.test.ts` | Compare with Anthropic Console usage | — |
| Atomic reservations | 50-question limit, $3 cap under 100 concurrent requests, expiry counted as spent | ✅ (in-memory store with the same semantics) | Redis Lua scripts against Upstash | — |
| Per-visitor limits | 5 per 5 minutes, 20 per day, per visitor; which limit applied and when it resets; refused questions not counted | ✅ `tests/limits.test.ts` (in-memory limiter) | Against Upstash (6th question in 5 minutes) | — |
| Request flow | Complete answer, truncation, refusal, error after send keeps reservation, no retries, budget refusal, rate limit, count fallback, history trimming | ✅ `tests/assistant.test.ts` | 25-question evaluation, twice per model | — |
| Thinking off | Zero thinking tokens recorded | ✅ (recorded field) | **Must show 0 for both models** | — |
| Validation and origin | Malformed input, history rules, foreign origins | ✅ `tests/security.test.ts` | — | — |
| Privacy headers | X-Robots-Tag directives, no-referrer, CSP, robots.txt allows crawling, no sitemap | ✅ unit + local server check | — | Read live headers and HTML |
| Evaluation access | Passphrase, signed expiring cookie, 404 when disabled | ✅ unit + local 404 check | Sign-in and lockout | Both paths return 404 |
| Content guardrails | 25 JD rows, no attainment, certification or event-leadership claims, disclaimer, no contact details | ✅ `tests/content.test.ts` | Answer review | — |
| UI | All tabs, simulator, MEDDPICC, assistant EN/PL, mobile, no console errors | ✅ local browser run | Phone and desktop on the protected deployment | Final link |
| Answer formatting (0.5.1) | Bold, paragraphs, bullet and numbered lists; no raw asterisks; no HTML from the model; Polish letters, %, € and punctuation kept | ✅ `tests/markdown.test.ts` + browser run with simulated answers | Check real answers from Sonnet in EN and PL | — |
| Floating assistant (0.5.1) | Closed by default; on all 7 sections; kept across sections, close and minimise; expand; Esc; focus on open/close; Tab kept inside on phones; full-screen on phones; button clears page end; prepared answers when AI is off | ✅ 41 browser checks (local build, simulated API) | Same on the Vercel deployment, desktop and a real phone | Final link |
| Answer tone (0.5.1) | Confident, evidence-led, gaps only when relevant, hard limits intact | ✅ instructions checked by unit tests | **Needs live questions**: tone cannot be proven without real answers | — |
| Limit-reached note (0.5.2) | Magdalena's note on the first limit, pointer afterwards; next-question time (temporary) vs tomorrow (daily); site-wide wording; question box disabled and lifted at reset; prepared answers during a limit with no server call; focus to the note; EN/PL; mobile | ✅ 30 browser checks (local build, simulated API) | Trigger a real temporary limit on the deployment | — |
| LinkedIn button (0.5.2) | Only a LinkedIn profile address accepted; new tab, no referrer; hidden when not set; no email or phone on the page | ✅ unit tests + browser check with a test address | With the real profile address | Final link |
| Answer language and Polish style (0.5.2) | Selected EN/PL passed to the model; Polish glossary and English sales terms in the instructions; "about 9.5 years" | ✅ instructions checked by unit tests | **Needs live questions in Polish and English** | — |
| Long conversations (0.5.3) | Answers longer than 2,000 characters (live case about 3,200; maximum length about 7,400) followed by 12–15 follow-ups in EN and PL: every request accepted; history at most 8 turns, alternating, each within limits; nothing rewritten except the shortened end | ✅ `tests/history.test.ts` + browser run against the real server validation (0.5.2 failed from the 2nd question; 0.5.3 accepted all 12) | Several long follow-up conversations on the deployment | — |
| Refused-request logging (0.5.3) | One line per refused request with reason and shape only; no question, history, IP or header values | ✅ unit test + local server log check | Read one in Vercel logs | — |
| Answer length and competitive claims (0.5.3) | Length bands 50–100 / 80–150 / up to 200–250 words; no repeated career history; no named competitors or "sold against Salesforce"; instructions within the size guard | ✅ instructions checked by unit tests | **Needs live questions**: simple, standard and strategy questions in EN and PL; check word counts and that no competitive claims appear | — |
