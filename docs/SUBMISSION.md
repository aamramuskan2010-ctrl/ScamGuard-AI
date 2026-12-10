# Competition submission checklist

Status captured on **10 Dec 2026**. Re-verify dated results before submitting; do not mark an
item complete if the live check fails.

## Identity

| Item | Value |
| --- | --- |
| Project | ScamGuard AI — explainable scam detection |
| Live demo | <https://scamguard-ai-rosy.vercel.app> |
| Repository | <https://github.com/aamramuskan2010-ctrl/ScamGuard-AI> (push pending — see below) |
| Stack | React + TypeScript SPA, Express + TypeScript API, SQLite/Supabase, optional Gemini / Safe Browsing / URLhaus |
| Languages | English, Hindi, Telugu (including Romanized input) |

## What is verified

| Area | Result |
| --- | --- |
| TypeScript | Server and client typecheck pass |
| Unit/API tests | **28/28 pass** (`npm test`) |
| Internal evaluation | **18/18 correct** on the golden set (100% precision/recall/F1; regression aid only, not a real-world benchmark) |
| Production build | Server `dist/` + client `dist/` build successfully |
| Route code splitting | Entry ~237 kB (73 kB gzip); dashboard isolated at ~419 kB (115 kB gzip); per-page lazy chunks |
| Live health | `GET /api/health` → `200` JSON |
| Live SPA | `/` and `/awareness` → `200` app shell |
| Live security headers | HSTS, `nosniff`, `DENY`, `no-referrer`, CSP on API and SPA |
| Live auth | Register, session, `/api/auth/me`, wrong password `401` |
| Live scanning | Phishing `99/critical`; benign `8/low`; URL `17/low` with DNS resolved |
| Live persistence | History and report detail readable in the same instance |
| Live failure paths | Unknown API `404`; unauthenticated history `401`; cross-origin write `403`; invalid/private URL `400`; OCR off `503` |
| Secret hygiene | No server keys found in served JS or repository |

## Integration status (honest)

| Integration | Status | Why |
| --- | --- | --- |
| Deterministic rule engine | **Live** | Always on; no external credentials |
| Persistence (SQLite) | **Live (demo)** | Works on Vercel under `/tmp`; ephemeral across cold starts |
| Persistence (Supabase) | **Not configured** | No `SUPABASE_URL` / service-role key; migration is documented |
| Gemini AI | **Unavailable** | No `GEMINI_API_KEY`; reports say so |
| Google Safe Browsing | **Unavailable** | No `GOOGLE_SAFE_BROWSING_KEY` |
| URLhaus | **Unavailable** | Requires abuse.ch `URLHAUS_AUTH_KEY` |
| Screenshot OCR | **Disabled on Vercel** | Tesseract cannot persist language data; enabled by default off-Vercel |
| PDF export | **Live** | Same-origin authenticated download |
| Docker image | **Not built here** | Docker is not installed on the verification machine |
| Render deployment | **Not performed** | No Render account/token available |
| GitHub push | **Blocked** | Authenticated account `abbujani` has pull-only access to the target repo (403) |

## Submission checklist

- [x] Feature-complete SPA and API
- [x] Deterministic, explainable scoring with evidence provenance
- [x] Auth, sessions, privacy mode, history, exports
- [x] English/Hindi/Telugu output
- [x] Honest `unavailable` states for unconfigured integrations
- [x] Strict typecheck and 28 passing tests
- [x] Production build and route-level code splitting
- [x] Live Vercel deployment verified end-to-end
- [x] No secrets in served bundles or git history
- [x] README, API, database, security, testing, deployment and evaluation docs
- [ ] Push source to the target GitHub repository (needs write access)
- [ ] Configure Gemini / Safe Browsing / URLhaus keys for live integration demos
- [ ] Configure Supabase for durable persistence (required for serious production use)
- [ ] Build and smoke-test the Docker image on a machine with Docker
- [ ] Deploy the persistent-disk version (Render/Docker) if durability is required
- [ ] Re-run the live smoke test after the final deployment

## How to finish the GitHub push

The local repository already has one commit on `main`. The authenticated GitHub account does
not have write permission to `aamramuskan2010-ctrl/ScamGuard-AI`.

Either:

1. Sign in to GitHub as the repository owner (or a collaborator with write access) and push:

   ```bash
   git push -u origin main
   ```

2. Or grant `abbujani` write access to the repository, then push.

3. Or provide a fine-grained token for the owner account and push with it:

   ```bash
   git remote set-url origin https://<token>@github.com/aamramuskan2010-ctrl/ScamGuard-AI.git
   git push -u origin main
   ```

Never commit the token; remove it from the remote URL afterwards.

## Reproduce the verification

```bash
npm run install:all
npm run typecheck
npm test
npm run build
# serve the production build
$env:NODE_ENV="production"; npm start
# then re-run docs/TESTING.md section 4 against the deployed URL
```
