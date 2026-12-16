# FULL CIRCLE | Magdalena Sendal

Independent candidate portfolio for the Salesforce **Territory Account Executive – Polish speaker** role (JR370360).
Implements approved prototype 0.4.1 (approved 16 Dec 2026). Version **0.5.2** (floating assistant, limit-reached note).

> FULL CIRCLE is an independent, Claude-powered portfolio project. It is not connected to any Salesforce organisation or data, is not powered by Agentforce, and is not an official Claudeforce or Salesforce implementation.

## What is in this repository

| Folder | Contents |
| --- | --- |
| `app/` | Pages and server routes (Next.js App Router) |
| `components/` | The seven tabs, the assistant panel, the evaluation page UI |
| `content/` | Approved portfolio content. `portfolio.json` was extracted directly from the approved prototype |
| `lib/` | Simulator, MEDDPICC logic, AI assistant flow, budget and rate-limit stores, security helpers |
| `tests/` | Automated tests (all with mocked services) |
| `docs/` | Environment variables, deployment guide, test register |
| `github-setup/` | Files to create in GitHub's web editor (the CI workflow) |

## Key behaviour

- **Seven tabs:** Home, Journey, Role Fit, Poland Territory, The Agentic Era, Proof, First 90 Days. Deep links use `#journey`, `#role-fit` and so on.
- **Ask about Magdalena:** floating chat (bottom-right, closed by default) with a third-person AI portfolio assistant, answering only from approved content. If the assistant is switched off or unavailable, the six suggested questions show prepared answers in English and Polish.
- **Budget and limits:** 50 live questions a day across the site, a $3 daily application cap, and 5 per 5 minutes or 20 per day per visitor. When a limit applies, visitors see a personal note from Magdalena with a LinkedIn button and the time they can ask again; suggested questions keep their prepared answers. Reservations are atomic and sized for the worst case. Automatic retries are off. Only complete answers are shown.
- **Privacy:** `X-Robots-Tag` plus robots meta tags (`noindex, nofollow, noarchive, nosnippet, noimageindex`) on every route, and `Referrer-Policy: no-referrer`. robots.txt allows crawling so these can be read. No sitemap, no analytics, fonts self-hosted.
- **Evaluation page** (`/admin/eval`): returns 404 unless `EVAL_ENABLED=true`. Server-side passphrase sign-in, a separate $5 budget, removed before launch.

## Commands (run by CI and Vercel, not by hand)

`npm ci` · `npm run typecheck` · `npm test` · `npm run build`

See `docs/ENVIRONMENT.md` and `docs/DEPLOYMENT.md`.
