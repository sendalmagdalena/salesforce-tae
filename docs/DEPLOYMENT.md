# Deployment guide (browser only, no terminal)

Claude guides each step in the chat and waits for your confirmation before the next. This page is the map.

## Phase 6 — private repository and protected deployment

| # | Where | Step | Done when |
| --- | --- | --- | --- |
| 1 | GitHub | Create a new **private** repository `full-circle`, with the **Node** `.gitignore` template and no README | Empty private repo exists |
| 2 | GitHub | Upload everything inside the unzipped `full-circle-0.5.0` folder (Add file → Upload files), then commit | Files visible in the repo |
| 3 | GitHub | Add file → Create new file → name `.github/workflows/ci.yml` → paste `github-setup/ci.yml` → commit | Actions tab shows a green run |
| 4 | GitHub | Settings → Code security: turn on secret scanning and push protection | Both enabled |
| 5 | Upstash | Create a new Redis database just for this project (region close to Dublin) and copy the REST URL and token | Database exists |
| 6 | Anthropic Console | Create a workspace `full-circle`, set a monthly spend limit ($25) with email notification, then create an API key in that workspace | Key copied once, stored safely |
| 7 | Vercel | Make sure Vercel Authentication will protect **all deployments**, then import the private repo as a new project | Project created |
| 8 | Vercel | Settings → Deployment Protection → Vercel Authentication → **All Deployments** | An incognito window shows a Vercel login |
| 9 | Vercel | Add the environment variables from `docs/ENVIRONMENT.md` (AI off at first), then redeploy | Site loads for you, behind login |
| 10 | Vercel | Set `AI_ENABLED=true`, redeploy, ask one question | A live answer appears |

## Phase 7 — live evaluation and testing

Set the `EVAL_*` variables, open `/admin/eval`, and run the 25 questions twice per model. Download the CSVs and share them for scoring. Then test on phone and desktop, and compare usage with the Anthropic Console.

## Phase 8 — recruiter-facing launch (only after your approval)

1. Delete `EVAL_ENABLED`, `EVAL_ADMIN_TOKEN`, `EVAL_SESSION_SECRET` and `AI_EVAL_SPEND_CAP_USD`, then redeploy.
2. Deployment Protection → **Standard Protection** (previews stay protected; the production URL opens without login).
3. Verify the live production URL: headers, meta tags, robots.txt, `/admin/eval` returns 404, the assistant answers.
4. Share the production link only.

Link-only access is not authentication: anyone who receives the link can open it. noindex asks compliant search engines not to index it.
