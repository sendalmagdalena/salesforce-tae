# Environment variable register (v0.5.2)

All values are set in **Vercel → Project → Settings → Environment Variables**. None is ever sent to the browser, and none belongs in GitHub.
Use values dedicated to this project only; do not reuse another project's keys, database or salts.

| Variable | Purpose | Required | Default |
| --- | --- | --- | --- |
| `AI_ENABLED` | `true` turns live answers on; anything else shows prepared answers only | Required | off |
| `ANTHROPIC_API_KEY` | Dedicated key from the dedicated Anthropic workspace | Required for live answers | — |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-5` or `claude-haiku-5-5`. Any other value switches the assistant off safely | Optional | `claude-sonnet-5-5` |
| `AI_EFFORT` | `low`, `medium` or `high` (higher is not allowed with thinking off) | Optional | `medium` |
| `AI_DAILY_QUESTION_LIMIT` | Site-wide questions per UTC day | Optional | `50` |
| `AI_DAILY_SPEND_CAP_USD` | Application daily spending cap | Optional | `3` |
| `AI_MAX_INPUT_TOKENS` | Cap on the complete request (instructions, evidence, history, question) | Optional | `10000` |
| `AI_MAX_OUTPUT_TOKENS` | Technical output ceiling | Optional | `1500` |
| `AI_RESERVATION_MARGIN` | Safety margin on token counts | Optional | `1.05` |
| `AI_REQUEST_TIMEOUT_MS` | Timeout for the single model call | Optional | `30000` |
| `AI_PRICE_INPUT_PER_MTOK` / `_OUTPUT_` / `_CACHE_WRITE_` / `_CACHE_READ_` | Price overrides (USD per million tokens) if Anthropic changes prices; the code holds verified prices for both allowed models | Optional | from code |
| `RATE_LIMIT_PER_VISITOR_5MIN` | Live questions per visitor per 5 minutes | Optional | `5` |
| `RATE_LIMIT_PER_VISITOR_DAY` | Live questions per visitor per UTC day | Optional | `20` |
| `IP_HASH_SALT` | Long random string; visitor IPs are stored only as salted hashes | Required for live answers | — |
| `UPSTASH_REDIS_REST_URL` | Dedicated Upstash Redis database REST URL | Required for live answers | — |
| `UPSTASH_REDIS_REST_TOKEN` | Its REST token | Required for live answers | — |
| `REDIS_KEY_PREFIX` | Project namespace for every key | Optional | `fullcircle:` |
| `CONTACT_LINKEDIN_URL` | Magdalena's LinkedIn profile for the contact button in her limit-reached note, e.g. `https://www.linkedin.com/in/…`. Only a LinkedIn profile address is accepted; anything else hides the button. Public: visible to anyone with the site link. Read at build time, so redeploy after changing it | Optional | button hidden |
| `ALLOWED_ORIGINS` | Extra allowed origins, comma-separated, e.g. a custom domain. The deployment's own Vercel URLs are allowed automatically | Optional | — |
| `EVAL_ENABLED` | `true` makes `/admin/eval` exist. **Development only; delete before launch** | Optional | off |
| `EVAL_ADMIN_TOKEN` | Evaluation passphrase, at least 24 random characters | Only with evaluation | — |
| `EVAL_SESSION_SECRET` | Signs the evaluation session cookie, at least 24 random characters | Only with evaluation | — |
| `AI_EVAL_SPEND_CAP_USD` | Cumulative evaluation budget | Only with evaluation | `5` |

## Spending controls: what each one covers

| Control | Covers | Does not cover |
| --- | --- | --- |
| Application daily cap ($3, 50 questions) | Questions sent through this site's assistant, using the app's own cost calculation | Any other use of the API key, a leaked key, billing differences |
| Anthropic workspace monthly spend limit (proposed $25) | All API use by keys in the dedicated workspace, including a leaked key | It is monthly, not daily |

The application cap is not a guarantee against unrelated API activity or compromised credentials. The Anthropic workspace limit is the backstop for those.

## Redis keys (all under `REDIS_KEY_PREFIX`)

`site:<day>:*` daily budget and reservations · `eval:*` evaluation budget · `rl:*` per-visitor limits · `evallock:*` sign-in lockout · `stats:site:<day>` and `stats:eval:<day>` monitoring counters (tokens, cost, stop reasons, errors). Question text is never stored.

## Limits (v0.5.2)

Live questions: 5 per visitor per 5 minutes, 20 per visitor per UTC day, 50 per UTC day across the site, $3 per UTC day application cap. Suggested questions always have prepared answers; during any limit these are shown without calling the model and are not counted. The 5-minute windows are fixed blocks (:00, :05, :10 …), so the time shown to the visitor is exact.

If `RATE_LIMIT_PER_VISITOR_5MIN` or `RATE_LIMIT_PER_VISITOR_DAY` are set in Vercel, they override these defaults: set them to 5 and 20, or delete them.
