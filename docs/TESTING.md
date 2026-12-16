# Test register (v0.5.0)

Status ladder: Proposed → Approved → Implemented → **Tested with mocks** → Tested live → Verified in production.
Nothing below is "production-ready" until the live and production columns are complete.

| Area | What is tested | Mocked (automated) | Live (Phase 7) | Production (Phase 8) |
| --- | --- | --- | --- | --- |
| Simulator maths | Defaults, extremes, rounding, quarterly totals | ✅ `tests/simulator.test.ts` | — | — |
| MEDDPICC workspace | Scoring, forecast category, next actions | ✅ | — | — |
| Cost arithmetic | Worst case per question, actual cost from usage, reservation ≥ actual | ✅ `tests/budget.test.ts` | Compare with Anthropic Console usage | — |
| Atomic reservations | 50-question limit, $3 cap under 100 concurrent requests, expiry counted as spent | ✅ (in-memory store with the same semantics) | Redis Lua scripts against Upstash | — |
| Per-visitor limits | 3 per 5 minutes, 10 per day, per visitor | ✅ | Against Upstash | — |
| Request flow | Complete answer, truncation, refusal, error after send keeps reservation, no retries, budget refusal, rate limit, count fallback, history trimming | ✅ `tests/assistant.test.ts` | 25-question evaluation, twice per model | — |
| Thinking off | Zero thinking tokens recorded | ✅ (recorded field) | **Must show 0 for both models** | — |
| Validation and origin | Malformed input, history rules, foreign origins | ✅ `tests/security.test.ts` | — | — |
| Privacy headers | X-Robots-Tag directives, no-referrer, CSP, robots.txt allows crawling, no sitemap | ✅ unit + local server check | — | Read live headers and HTML |
| Evaluation access | Passphrase, signed expiring cookie, 404 when disabled | ✅ unit + local 404 check | Sign-in and lockout | Both paths return 404 |
| Content guardrails | 25 JD rows, no attainment, certification or event-leadership claims, disclaimer, no contact details | ✅ `tests/content.test.ts` | Answer review | — |
| UI | All tabs, simulator, MEDDPICC, assistant EN/PL, mobile, no console errors | ✅ local browser run | Phone and desktop on the protected deployment | Final link |
