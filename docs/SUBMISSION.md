# Competition submission checklist

Status captured on **12 Dec 2026** (live deployment re-verified 12 Dec 2026). Re-verify dated
results before submitting; do not mark an item complete if the live check fails.

## Identity

| Item | Value |
| --- | --- |
| Project | ScamGuard AI — explainable scam detection |
| Live demo | <https://scamguard-ai-rosy.vercel.app> |
| Repository | <https://github.com/aamramuskan2010-ctrl/ScamGuard-AI> (`main`) |
| Stack | React + TypeScript SPA, Express + TypeScript API, SQLite/Supabase, optional Gemini / Safe Browsing / URLhaus |
| Languages | English, Hindi, Telugu (including Romanized input) |

## What is verified

| Area | Result |
| --- | --- |
| TypeScript | Server and client typecheck pass |
| Unit/API tests | **30/30 pass** (`npm test`) |
| Internal evaluation | **18/18 correct** on the golden set (100% precision/recall/F1; regression aid only, not a real-world benchmark) |
| Production build | Server `dist/` + client `dist/` build successfully |
| Route code splitting | Entry ~237 kB (73 kB gzip); dashboard isolated at ~419 kB (115 kB gzip); per-page lazy chunks |
| Live health | `GET /api/health` → `200` JSON |
| Live SPA | `/`, `/awareness`, `/emergency` → `200` app shell |
| Live security headers | HSTS, `nosniff`, `DENY`, `no-referrer`, CSP on API and SPA (Google Identity Services allowed) |
| Live auth | Register, session, `/api/auth/me`, wrong password `401`; sign-in offers email + Google |
| Live emergency directory | 1930 `tel:` link, cybercrime.gov.in, Chakshu/Sanchar Saathi links render |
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
| Google sign-in | **Unavailable until configured** | Set `GOOGLE_CLIENT_ID` (public, no secret); UI shows "Not configured" otherwise |
| Email + password sign-in | **Live** | scrypt hashing, httpOnly sessions |
| Emergency reporting directory | **Live** | Official 1930 / cybercrime.gov.in / Chakshu–Sanchar Saathi links |
| Screenshot OCR | **Disabled on Vercel** | Tesseract cannot persist language data; enabled by default off-Vercel |
| PDF export | **Live** | Same-origin authenticated download |
| Docker image | **Not built here** | Docker is not installed on the verification machine |
| Render deployment | **Not performed** | No Render account/token available |
| GitHub push | **Pushed** | `main` is on GitHub; all commits authored by `Aamra Muskan` |

## Submission checklist

- [x] Feature-complete SPA and API
- [x] Deterministic, explainable scoring with evidence provenance
- [x] Auth, sessions, privacy mode, history, exports
- [x] Email + password sign-in, plus optional Google sign-in with an honest "Not configured" state
- [x] Emergency scam-response & reporting directory (1930, cybercrime.gov.in, Chakshu–Sanchar Saathi)
- [x] English/Hindi/Telugu output
- [x] Honest `unavailable` states for unconfigured integrations
- [x] Strict typecheck and 30 passing tests
- [x] Production build and route-level code splitting
- [x] Live Vercel deployment verified end-to-end
- [x] No secrets in served bundles or git history
- [x] README, API, database, security, testing, deployment and evaluation docs
- [x] Push source to the target GitHub repository
- [ ] Configure Gemini / Safe Browsing / URLhaus keys for live integration demos
- [ ] Configure Supabase for durable persistence (required for serious production use)
- [ ] Build and smoke-test the Docker image on a machine with Docker
- [ ] Deploy the persistent-disk version (Render/Docker) if durability is required
- [ ] Re-run the live smoke test after the final deployment

## GitHub repository

The source is pushed to <https://github.com/aamramuskan2010-ctrl/ScamGuard-AI>. The active
`gh` account on this machine is `aamramuskan2010-ctrl` (the owner); `abbujani` remains stored
as a second account. All commits on `main` are authored and committed as **Aamra Muskan**
using the owner account's GitHub noreply address.

Future changes:

```bash
git add -A
git commit -m "describe the change"
git push
```

The Vercel demo was deployed from the local working tree with the Vercel CLI. It is not yet
connected to the GitHub repository for automatic deployments; connect it in the Vercel project
settings if you want each push to deploy automatically.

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
