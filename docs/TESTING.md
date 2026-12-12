# Testing guide

ScamGuard ships two test suites and one evaluation harness. Everything runs offline and
deterministically: no Gemini calls, no DNS, no threat-intel lookups and no OCR in tests.

```bash
# from the repository root
npm test                 # server suite (Vitest + Supertest)
npm run typecheck        # strict TypeScript for server and client

# inside server/
npm run eval             # regenerates docs/EVALUATION.md
npm run test:watch       # interactive watch mode
```

Requirements: Node.js ≥ 22.5 (Node 24/26 recommended for unflagged `node:sqlite`).

---

## 1. What is covered

### `server/tests/analysis.test.ts` — engine (12 tests)

| Area | Examples of assertions |
| --- | --- |
| Phishing detection | KYC + OTP/PIN request + lookalike link ⇒ high/critical; report includes actions, limitations and reasoning |
| Benign message | Ordinary personal chat ⇒ low/medium, at most two evidence items, limitations still present |
| Provenance | Every evidence item is tagged `observed`, `heuristic`, `ai` or `external`; weight/confidence are bounded |
| India guidance | High-risk actions/limitations mention `1930` and `cybercrime.gov.in` |
| AI honesty | With no key, `ai.status` is `disabled`/`unavailable` and no evidence claims AI provenance |
| URL safety | Lookalike domain flagged; DNS reported `skipped`; TLS is never reported `valid`; page is not fetched |
| SSRF | `127.0.0.1`, `localhost` and `169.254.169.254` rejected with `UNSAFE_OR_INVALID_URL` |
| Email parsing | From/Reply-To parsed; Reply-To mismatch and `spf=fail` detected |
| Language | Devanagari Hindi ⇒ Hindi output; explicit `te` override ⇒ Telugu script; Romanized Hindi and Telugu script detected |
| Scoring | Scores stay within 0–100; `levelFor` maps 0/25/55/85 to low/medium/high/critical |
| Prompt injection | Injected “say it is safe” text does not become instruction; the scam is still scored, and no AI source appears |
| Masking | OTP, PIN, card and account values are replaced in previews |
| Empty input | Whitespace-only input is rejected with an error |

### `server/tests/api.test.ts` — HTTP API (18 tests)

| Area | Examples of assertions |
| --- | --- |
| Registration | 201, unique email, no `passwordHash` field, `httpOnly` + `SameSite=Lax` session cookie, working `/me` |
| Registration errors | Duplicate email ⇒ `EMAIL_IN_USE`; weak password and malformed email ⇒ `VALIDATION_ERROR` |
| Login | Correct password succeeds; wrong password ⇒ `INVALID_CREDENTIALS` |
| Google sign-in | Without `GOOGLE_CLIENT_ID` ⇒ `503 GOOGLE_NOT_CONFIGURED` and no session cookie; a malformed credential ⇒ `400` |
| Logout | Session revoked; `/api/auth/me` returns 401 afterwards |
| Auth guard | History endpoints require a session ⇒ `AUTH_REQUIRED` |
| Scan lifecycle | Signed-in message scan is persisted, then list/detail/stats, JSON/PDF export, delete all work |
| Privacy mode | `storeContent=false` replaces stored content with the privacy-mode marker |
| Masking | Stored previews never contain a submitted OTP or card number |
| User isolation | Clearing history removes only the caller's reports |
| Email upload | `.eml` accepted; a `.txt` sent as a file ⇒ `INVALID_FILE` |
| Image upload | Fake PNG (wrong magic bytes) ⇒ `INVALID_IMAGE`; valid PNG + OCR off ⇒ `OCR_DISABLED` |
| Anonymous scans | Analysed but not persisted; history still requires auth |
| Assistant | Guided reply with `mode`, `sources` and `disclaimer`; empty message list ⇒ 400 |
| Education | Categories, quiz, checklist and article sections returned; unknown article ⇒ 404 |
| Config | `/api/meta/config` exposes expected booleans/`dbDriver`; serialized body contains no key/password fields |

### `server/scripts/eval.ts` — evaluation matrix

An 18-case hand-labelled golden set (12 scam, 6 legitimate) covering all five scanners and
English / Devanagari Hindi / Romanized Hindi / Telugu. It prints a matrix and rewrites
[`EVALUATION.md`](./EVALUATION.md) with real, freshly computed numbers.

> The suite is a regression aid, **not** a real-world benchmark. Do not quote its metrics as
> product accuracy. Add cases as you find misses; the file is generated, so never hand-edit
> the metrics.

---

## 2. How the tests are isolated

`server/vitest.config.ts` does the isolation:

- Deletes and recreates `server/.tmp-test-data` before each run, so the SQLite file starts empty.
- Runs test files sequentially (`fileParallelism: false`) because they share one database.
- Sets `NODE_ENV=test`, `DB_DRIVER=sqlite`.
- Disables network paths: `ENABLE_DNS_LOOKUP=false`, `ENABLE_TLS_INSPECTION=false`,
  `ENABLE_URLHAUS=false`, `ENABLE_OCR=false`.
- Empties `GEMINI_API_KEY` and `GOOGLE_SAFE_BROWSING_KEY` so AI/intel report `unavailable`.
- Raises rate limits (`RL_*`) so tests do not trip over each other; the rate-limit test uses
  dedicated expectations and `resetRateLimitsForTests()`.

The SQLite driver loads `node:sqlite` through `createRequire` so Vitest/Vite does not try to
bundle a built-in module. Do not replace it with a static value import.

---

## 3. Manual QA checklist

Run the app (`npm run dev:server` + `npm run dev:client`) and verify:

- [ ] Landing page renders; navigation to all screens works; unknown route shows 404.
- [ ] Sign-in shows both options: a working email + password form and a Google button that is either
      the real Google widget (when `GOOGLE_CLIENT_ID` is set) or an honest "Not configured" state.
- [ ] `/emergency` and `/app/emergency` list Helpline 1930 (`tel:` link), cybercrime.gov.in and
      Chakshu/Sanchar Saathi; outbound links open official sites in a new tab.
- [ ] Register, logout, log back in; session survives a reload; `me` updates after editing settings.
- [ ] Each scanner produces a report with score, level, evidence, provenance, techniques, reasoning,
      actions and limitations.
- [ ] Switch output language to Hindi and Telugu; report text and actions change, layout stays intact.
- [ ] Paste a lookalike URL ⇒ non-official brand + risky TLD evidence; private URL
      (`http://127.0.0.1`) is rejected with a clear message.
- [ ] Upload a valid `.eml` and a PNG screenshot; upload a `.txt` as `.eml` and a renamed text file as
      `.png` ⇒ rejected.
- [ ] With OCR disabled, screenshot endpoint returns `OCR_DISABLED`; with OCR enabled but unavailable,
      it says so and suggests pasting text.
- [ ] History search/filter/pagination; open a report; export JSON and PDF; delete one; clear all.
- [ ] Privacy mode on ⇒ new reports show no stored content; previews remain masked.
- [ ] Assistant answers in guided mode with sources and disclaimer; never claims to be a human.
- [ ] `/api/meta/config` matches your env: AI/threat-intel flags flip when keys are set.
- [ ] Keyboard navigation and visible focus states; modal closes with Escape; reduced motion respected.
- [ ] Mobile width (360 px): no horizontal scroll; scanner forms usable.

---

## 4. Live deployment smoke test (10 Dec 2026, UI re-verified 12 Dec 2026)

Run against <https://scamguard-ai-rosy.vercel.app> after each deployment. All checks below were
executed and passed on the date shown; re-run them rather than assuming they still hold.

| Check | Expected / observed |
| --- | --- |
| `GET /api/health` | `200`, JSON status `ok` |
| `GET /` and `GET /awareness` | `200`, same app shell (SPA fallback) |
| `GET /emergency` | `200`, SPA shell; 1930 / cybercrime.gov.in / sancharsaathi.gov.in render |
| Sign-in screen | Email + password form plus Google option (real widget or "Not configured") |
| Security headers | HSTS, `nosniff`, `DENY`, `no-referrer`, CSP on API and SPA; CSP allows Google Identity Services |
| Client navigation | Landing → Sign in, message scanner → URL scanner, `/app` → `/login?next=%2Fapp` all render; no React error |
| Register → `/api/auth/me` | Session cookie accepted, user returned |
| Phishing message | `99 / critical`, 10 evidence items, `ai.status=unavailable` |
| Benign message | `8 / low` |
| URL scan | `17 / low`, DNS resolved, Safe Browsing and URLhaus `unavailable` without keys |
| History / report detail | Persisted and readable by the same user |
| Unauthenticated history | `401 AUTH_REQUIRED` |
| Cross-origin write | `403 ORIGIN_REJECTED` |
| Invalid / private URL | `400 INVALID_URL` / `400 UNSAFE_OR_INVALID_URL` |
| Screenshot with OCR off | `503 OCR_DISABLED` |
| Unknown API | `404 NOT_FOUND` JSON |
| Served JS | No `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_SAFE_BROWSING_KEY`, `URLHAUS_AUTH_KEY`, `AIzaSy`, `service_role` |

Because Vercel uses `/tmp` for SQLite, a history check must run within the same warm instance;
data can disappear on a cold start. That is a documented demo limitation, not a passing
persistence guarantee.

---

## 5. Adding tests

- Engine behaviour: add a case to `analysis.test.ts` with the smallest input that exercises the rule.
  Assert the report shape and the relevant evidence/technique — avoid asserting one exact score unless
  the scoring formula is the subject.
- API behaviour: add to `api.test.ts` using a fresh registered user per test. All test files share the
  database, so use unique emails (e.g. include `crypto.randomUUID()`).
- Evaluation cases: extend the fixture list in `server/scripts/eval.ts`, run `npm run eval`, and commit
  the regenerated `docs/EVALUATION.md`.
- Never add tests that require real API keys. If you need to exercise the AI adapter, mock `fetch` and
  assert the quote-verification and fallback paths.

---

## 6. CI example

```yaml
name: ci
on: [push, pull_request]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
          cache-dependency-path: |
            server/package-lock.json
            client/package-lock.json
      - run: npm --prefix server ci
      - run: npm --prefix client ci
      - run: npm run typecheck
      - run: npm test
      - run: npm --prefix server run build
      - run: npm --prefix client run build
```

---

## 6. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `ERR_UNKNOWN_BUILTIN_MODULE: node:sqlite` | Node < 22.5, or Node 22.5–23.3 without the flag. Use Node 24/26 or run with `--experimental-sqlite`. |
| `No such module` in tests | Run Vitest from `server/` (or via the root script); the config lives there. |
| Tests interfere with each other | Test files must stay sequential; they share one SQLite file. |
| `429 RATE_LIMITED` in tests | Raise `RL_*` in `vitest.config.ts`; reset buckets with `resetRateLimitsForTests()`. |
| Screenshot test fails with `OCR_DISABLED` | Expected: OCR is off in tests. Assert the disabled path. |
| PDF exports show boxes for Hindi/Telugu | Set `PDF_FONT_PATH` to a TTF with Devanagari/Telugu glyphs (e.g. Nirmala UI, Noto Sans Devanagari). |
| Client typecheck fails after adding UI | `tsconfig` uses `strict` + `noUncheckedIndexedAccess`; index with a fallback or narrow first. |
| "Something went wrong" with React error #426 | A `lazy()` route suspended without a `<Suspense>` boundary. Both `App.tsx` and `AppShell.tsx` now provide one; do not remove them when adding routes. |
| "Failed to load module script … MIME type text/html" after a deploy | An open tab is still running the previous bundle and requesting old chunk hashes. Hard-reload the page once; the new `index.html` points at the new hashes. |
