# ScamGuard AI

Explainable scam detection for India-focused phishing, fraud and social-engineering messages.
Scan a **message, URL, email (.eml), screenshot or offer**, get a 0–100 risk score with
evidence, techniques, reasoning and next steps — in **English, Hindi or Telugu** (including
Romanized Hindi/Telugu input).

This repository contains the full product: React + TypeScript frontend, Express + TypeScript
API, persistent storage and authentication, a deterministic analysis engine, and optional
Gemini / Google Safe Browsing / URLhaus / Supabase integrations. Missing credentials produce
**honest "unavailable" states**, never fabricated AI output.

> **What is real here?** The rule engine, URL/email parsing, scoring, persistence, auth,
> exports, localization and UI are fully implemented and tested. Live AI and threat-intel
> calls are implemented but cannot be exercised without your own API keys. No accuracy
> figure is published because none has been measured on real-world traffic.
>
> **Live demo:** <https://scamguard-ai-rosy.vercel.app> — verified on 12 Dec 2026. The Vercel
> deployment runs the same Express app in a container. It uses ephemeral SQLite storage and
> disables OCR (see [Deployment](#deployment)); configure Supabase for durable data.
>
> **Source:** <https://github.com/aamramuskan2010-ctrl/ScamGuard-AI>

---

## Contents

- [Quick start](#quick-start)
- [Features](#features)
- [How detection works](#how-detection-works)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Project layout](#project-layout)
- [Security](#security)
- [Testing and evaluation](#testing-and-evaluation)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Limitations](#limitations)

---

## Quick start

Requirements: **Node.js ≥ 22.5** (Node 24/26 recommended; `node:sqlite` is built in) and npm.

```bash
npm run install:all     # installs server/ and client/ dependencies

# Terminal 1 — API on http://localhost:8787
npm run dev:server

# Terminal 2 — UI on http://localhost:5173 (proxies /api to the server)
npm run dev:client
```

Open http://localhost:5173. You can scan without an account; sign up if you want history,
statistics and PDF/JSON exports.

Production build (single server serves both API and SPA):

```bash
npm run build
# Windows PowerShell:
$env:NODE_ENV="production"; npm start
# macOS/Linux:
NODE_ENV=production npm start
```

Then open http://localhost:8787.

No keys are required. To enable integrations, copy `.env.example` to `server/.env` and set
what you have. See [Configuration](#configuration).

---

## Features

### Scanners

| Scanner | Input | What it analyses |
| --- | --- | --- |
| Message | SMS / WhatsApp / chat text | urgency, threats, credential and OTP requests, payment pressure, lookalike links, brand impersonation, job/loan/refund patterns |
| URL | Web address | IDN/homoglyph checks, lookalike brands, risky TLDs, shorteners, embedded credentials, IP literals, punycode, DNS (optional), TLS (optional), blocklists (optional) |
| Email | Pasted raw email or `.eml` upload | header parsing, From/Reply-To/Return-Path mismatches, SPF/DKIM/DMARC results, display-name impersonation, links and body content |
| Screenshot | PNG / JPEG / WebP (≤ 5 MB) | magic-byte validation, then Tesseract OCR (or Gemini Vision when configured) and the same text pipeline |
| Offer | Job / investment / loan / prize offer text | guaranteed-return promises, advance fees, recruitment deposits, unrealistic payouts, collection accounts |

### Reports

Every report includes:

- **Score 0–100** mapped to Low (0–24), Medium (25–54), High (55–84), Critical (85–100).
- **Verdict, summary and detected language** (output localized to EN/HI/TE).
- **Evidence** with provenance: `observed` (parsed fact), `heuristic` (rule), `ai` (model), `external` (blocklist).
- **Techniques** with human-readable names.
- **Reasoning**, **confidence**, **scoring breakdown** and **limitations**.
- **Recommended actions**, including India-specific recovery: bank first, then
  [cybercrime.gov.in](https://cybercrime.gov.in) / **1930** within the golden hour.
- URL, email-header and Intel details when relevant.
- PDF and JSON export (signed-in users).

### Emergency response & reporting directory

A dedicated page (`/emergency`, also `/app/emergency`) with the official Indian channels and
rapid containment steps:

- **Helpline 1930** — national financial-fraud helpline (Ministry of Home Affairs).
- **[cybercrime.gov.in](https://cybercrime.gov.in)** — National Cyber Crime Reporting Portal for
  financial and other cyber-fraud complaints.
- **Chakshu — Sanchar Saathi** ([sancharsaathi.gov.in](https://sancharsaathi.gov.in)) — Department
  of Telecommunications portal to report fraud calls/SMS/WhatsApp, check IMEI and block lost phones.
- Escalation links (RBI Ombudsman, SEBI, CERT-In) and a "golden hour" checklist covering bank
  freeze, credential rotation, evidence capture and identity protection.

### Sign-in

- **Email + password** sign-in always works with no setup (scrypt hashing, httpOnly sessions).
- **Google sign-in** uses Google Identity Services and is enabled by setting only
  `GOOGLE_CLIENT_ID` (no client secret). The server verifies the Google ID token and requires a
  verified email. When the variable is unset the button renders a clear **"Not configured"**
  state instead of a fake flow. See [Configuration](#configuration).

### Platform

- All screens: landing, login, register, dashboard, five scanners, assistant, reports,
  report detail, awareness hub, emergency directory, settings, plus a 404 page.
- Guided safety assistant with a compact safe-markdown renderer; AI mode when Gemini is
  configured, otherwise a transparent rule-based guide with official sources.
- Awareness hub: guides, knowledge-check quiz, safety checklist, official links.
- Persistent history with search, kind/risk filters, pagination, per-report delete and
  clear-all.
- Account settings: name, locale, privacy mode (`storeContent`), service status, account deletion.
- Responsive glassmorphism UI (navy / electric blue / violet) with light/dark-safe tokens,
  keyboard-accessible dialogs and reduced-motion-friendly transitions.
- Route-level code splitting: the landing page loads eagerly; every scanner, report and
  settings screen is a lazy chunk. The production entry bundle is ~237 kB (~73 kB gzip), and
  the chart-heavy dashboard is isolated in its own ~419 kB (~115 kB gzip) chunk.

---

## How detection works

1. **Normalize** — strip invisible characters, NFKC-normalize, detect homoglyphs, cap input
   length, extract URLs, emails, phones, amounts, UPI IDs, OTP-like codes and crypto addresses.
2. **Parse by kind** — URL structure/domain analysis, RFC-style email header parsing, OCR text
   for screenshots.
3. **Match rules** — weighted, per-category indicators (urgency, threat, credentials, payment,
   impersonation, support, job, investment, secrecy, refund, etc.). Negated warnings such as
   “never share your OTP” are treated as safety signals, not requests.
4. **Check reputation (optional)** — DNS, TLS and threat-intel providers. The inspected page is
   **never fetched or executed**.
5. **Ask the AI (optional)** — Gemini receives clearly delimited untrusted content with
   instructions to treat it as data, a strict JSON schema, and post-validation: any evidence
   quote that does not appear verbatim in the input is discarded.
6. **Score** — weighted evidence is combined with a logistic mapping, adjusted for benign
   signals, and clamped to 0–100. The report exposes the exact computation.
7. **Localize** — verdict, summary, actions and limitations are generated in the output language.

The engine is deterministic without AI/intel, so tests and the evaluation suite are reproducible.

---

## Configuration

All server variables are documented in [`.env.example`](./.env.example). The important ones:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `8787` | API port |
| `CLIENT_ORIGIN` | localhost origins | CORS allow-list (comma separated) |
| `DATA_DIR` | `server/data` | SQLite location (use a persistent disk in production) |
| `DB_DRIVER` | `sqlite` | `sqlite` or `supabase` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | — | Required for `DB_DRIVER=supabase` |
| `GEMINI_API_KEY` | — | Enables AI interpretation, assistant AI mode and vision OCR fallback |
| `GOOGLE_SAFE_BROWSING_KEY` | — | Enables Safe Browsing lookups |
| `ENABLE_URLHAUS` | `true` | Enable URLhaus (requires `URLHAUS_AUTH_KEY`; sends the URL to abuse.ch) |
| `URLHAUS_AUTH_KEY` | — | abuse.ch Auth-Key for the URLhaus v1 API (optional; provider is unavailable without it) |
| `ENABLE_DNS_LOOKUP` | `true` | DNS resolution of inspected URLs |
| `ENABLE_TLS_INSPECTION` | `false` | TLS certificate inspection (no HTTP request) |
| `ENABLE_OCR` | `true` | Screenshot OCR endpoint |
| `GOOGLE_CLIENT_ID` | — | Enables Google sign-in (Google Identity Services; no client secret) |
| `SECURE_COOKIES` | `true` in production | Secure session cookie |
| `TRUST_PROXY` | `false` | Trust `X-Forwarded-*` behind a proxy |

Client (`client/.env`): `VITE_API_BASE` when the API is on another origin, `VITE_API_PROXY` for
the dev proxy. Secrets must never be placed in `VITE_*` variables — they are bundled into the browser.

**Google sign-in setup:** create an OAuth 2.0 **Web** client in Google Cloud Console →
APIs & Credentials, add your origins (e.g. `http://localhost:5173` and your production domain) to
*Authorized JavaScript origins*, then set `GOOGLE_CLIENT_ID` in the server environment. Only the
public client ID is used; no client secret is stored or shipped.

---

## Scripts

From the repository root:

| Command | Description |
| --- | --- |
| `npm run install:all` | Install server and client dependencies |
| `npm run dev:server` | API in watch mode |
| `npm run dev:client` | Vite dev server |
| `npm run build` | Compile server + build client |
| `npm start` | Run the built server |
| `npm test` | Server test suite (Vitest + Supertest) |
| `npm run typecheck` | Strict typecheck of both packages |

Inside `server/`: `npm run eval` regenerates the evaluation matrix.

---

## Project layout

```
Scam Guard/
├─ client/                 React 19 + Vite 6 + Tailwind v4 SPA
│  ├─ src/components/      UI primitives, report renderer, layout
│  ├─ src/context/         auth, locale, config, toast
│  ├─ src/pages/           landing, auth, dashboard, scanners, reports, awareness, settings
│  └─ src/lib/             typed API client, types, formatting
├─ server/                 Express 4 + TypeScript API (ESM, NodeNext)
│  ├─ src/services/analysis/   language, text, rules, brands, url, email, ocr, score, intel, i18n
│  ├─ src/services/ai/         Gemini adapter (schema + quote verification)
│  ├─ src/db/                  SQLite store, Supabase store, aggregation
│  ├─ src/routes/              auth, scans, history, assistant, education
│  ├─ src/middleware/          headers, CORS, rate limiting, errors
│  ├─ scripts/eval.ts          internal evaluation harness
│  └─ tests/                   analysis golden set + API integration tests
├─ docs/                   API, database, security, testing, deployment, evaluation
├─ Dockerfile, render.yaml Deployment helpers
└─ .env.example
```

---

## Security

Implemented controls (details in [docs/SECURITY.md](./docs/SECURITY.md)):

- scrypt password hashing, opaque DB-backed session tokens (SHA-256 stored), httpOnly +
  SameSite=Lax cookies, optional Bearer tokens, expiry and revocation.
- Zod validation on every request body; parameterized SQL everywhere.
- Per-scope in-memory rate limits (auth/scan/assistant/global) with standard headers.
- Upload size caps, MIME + magic-byte checks, `.eml` / image allow-lists.
- SSRF defence: private/localhost/metadata hosts rejected; no page fetches; DNS/TLS opt-in.
- Output escaping in React; a CSP that allows only same-origin assets; no `dangerouslySetInnerHTML`
  for user or model content.
- Prompt-injection defence: untrusted content is delimited, instructions forbid following it,
  responses are schema-validated and quotes verified.
- Privacy mode: content can be excluded from stored reports; previews are always masked
  (OTP, PIN, card, account, phone, email).
- No secrets in the client; config endpoint exposes capability flags only.

Residual risks are listed in the security document (in-memory rate limits are per instance,
SQLite is single-node, OCR language data is downloaded at runtime, optional services receive
the inspected URL).

---

## Testing and evaluation

```bash
npm --prefix server test        # 30 tests: analysis golden set + API integration
npm --prefix server run eval    # regenerates docs/EVALUATION.md
npm run typecheck
```

Coverage includes: phishing SMS, clean messages, lookalike URLs, SSRF rejection, email header
mismatches, Hindi/Romanized Hindi/Telugu, prompt injection, masking, score thresholds, auth
lifecycle, Google sign-in unavailable/invalid states, persistence, privacy mode, exports, uploads,
assistant and education endpoints.

The evaluation matrix ([docs/EVALUATION.md](./docs/EVALUATION.md)) is generated from an
18-case hand-labelled suite. It deliberately states that it is **not** a real-world accuracy
benchmark.

---

## Deployment

**Verified live:** <https://scamguard-ai-rosy.vercel.app> (Vercel, container runtime, production
target). `/api/health` returns JSON, `/` and deep SPA links return the app shell, registration,
login, message/URL scanning, history and report retrieval were exercised against the live URL.
Security headers are present on HTML responses and the served JavaScript contains no API keys.

A multi-stage [Dockerfile](./Dockerfile) builds the client and server and runs as a non-root
user. [render.yaml](./render.yaml) is a starting point for Render (Docker + persistent disk).
Step-by-step options for Docker, Render, Vercel and split frontend/API hosting are in
[docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

> **Vercel caveat:** the serverless/container demo cannot provide durable storage or OCR.
> SQLite lives on `/tmp` (ephemeral across cold starts) and `ENABLE_OCR` defaults to `false`
> on Vercel. For a real deployment use Render/Docker with a persistent disk or configure
> `DB_DRIVER=supabase` with a Supabase project.

Production checklist: set `NODE_ENV=production`, `CLIENT_ORIGIN` to your real origin,
`TRUST_PROXY=true` behind a proxy, `SECURE_COOKIES=true` on HTTPS, mount a persistent volume at
`DATA_DIR`, and run one instance with SQLite (or migrate to Supabase for multi-instance).

---

## Documentation

- [API reference](./docs/API.md)
- [Database schema and migrations](./docs/DATABASE.md)
- [Security model](./docs/SECURITY.md)
- [Testing guide](./docs/TESTING.md)
- [Deployment guide](./docs/DEPLOYMENT.md)
- [Evaluation matrix](./docs/EVALUATION.md)
- [Competition submission checklist](./docs/SUBMISSION.md)

---

## Limitations

- Detection is **assistive**, not a guarantee. Novel scams, image-only content and context
  outside the message can be missed. Always verify through an official channel you already trust.
- Without `GEMINI_API_KEY`, reports contain no AI interpretation and say so. Without
  `GOOGLE_SAFE_BROWSING_KEY`, that provider is reported as unavailable.
- URL analysis does not load the page, so visual cloning and redirect chains are not observed.
- OCR quality depends on the screenshot; the first run downloads Tesseract language data.
- PDFs for Hindi/Telugu need a Unicode font (`PDF_FONT_PATH`) for correct glyphs in exported
  reports; on-screen reports are unaffected.
- No accuracy claim is made anywhere in this project. The internal evaluation suite is a
  regression aid, not a benchmark.

India: if money was lost, contact your bank immediately, then report at
[cybercrime.gov.in](https://cybercrime.gov.in) or call **1930**. Report fraud calls/SMS to
[Chakshu on Sanchar Saathi](https://sancharsaathi.gov.in). The in-app
[emergency directory](/emergency) collects these official channels.
