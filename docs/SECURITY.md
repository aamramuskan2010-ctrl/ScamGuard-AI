# Security model

ScamGuard handles untrusted text, URLs, email files and images, and stores user accounts and
optional scan history. This document describes the controls in the code, what they protect
against, and the residual risks you should own when deploying.

---

## 1. Authentication and sessions

- Passwords are hashed with **scrypt** (`N=16384, r=8, p=1`, 64-byte key, 16-byte random salt)
  and compared in constant time with `crypto.timingSafeEqual`. The stored format is
  `scrypt$N$r$p$salt$hash`.
- Login and registration return an opaque **32-byte base64url token**. Only its SHA-256 hash is
  stored in `sessions`, so a database read does not yield usable tokens.
- The token is set as a cookie `sg_session` with `HttpOnly`, `SameSite=Lax`, `Path=/`, an
  explicit expiry, and `Secure` when `SECURE_COOKIES=true` (default in production).
- `Authorization: Bearer <token>` is accepted for API clients. The token is returned only at
  login/registration.
- Sessions expire after `SESSION_TTL_DAYS` (default 30). Expired sessions are deleted on use;
  logout and account deletion revoke the current session immediately.
- `GET /api/auth/me` never returns the password hash. All public user objects are built by an
  explicit allow-list (`publicUser`).
- Registration/login are rate-limited (`RL_AUTH`, default 20 per 15 minutes) keyed by user id
  when authenticated, otherwise by IP. The response does not reveal whether an email exists
  during login (`INVALID_CREDENTIALS` for both cases).
- **Google sign-in** (optional) uses Google Identity Services. The browser receives a signed ID
  token; the server verifies it with Google, pins the audience to `GOOGLE_CLIENT_ID`, requires a
  verified email and rejects expired tokens. Only the public client ID is stored — no client
  secret is kept or shipped. With no client ID the endpoint returns `503 GOOGLE_NOT_CONFIGURED`
  and the UI never creates a session.

**Residual risk:** email/password users have no email verification, password reset or MFA. Adding
those requires an email provider and additional rate-limited endpoints. Google sign-in only covers
accounts that use it. Session tokens are bearer credentials — protect them like passwords.

## 2. CSRF and CORS

- `SameSite=Lax` blocks cross-site cookie attachment for non-GET requests in modern browsers.
- A second check (`originCheck`) rejects state-changing requests that carry a session **cookie**
  when an `Origin` header is present and not listed in `CLIENT_ORIGIN`. Requests without an
  `Origin` header (curl, server-to-server) are allowed; Bearer-token requests are not subject to
  the origin check.
- CORS allows only `CLIENT_ORIGIN` origins, with credentials, and only the methods actually used.
  Preflight cache is 10 minutes.

**Residual risk:** `Origin` is a browser-enforced header and can be forged by non-browser
clients. That is acceptable because those clients do not automatically carry the victim's cookie.
If you need stronger CSRF protection, add a double-submit token.

## 3. Input validation and injection

- Every body/query is parsed with **Zod** (`parseWith`); unknown fields are ignored, limits are
  explicit (`text` ≤ `MAX_INPUT_CHARS + 2000`, email ≤ 1 MB, query strings ≤ 120 chars, etc.).
- All database access uses **prepared statements with bound parameters** (SQLite) or the
  Supabase query builder (PostgREST, parameterized). No SQL string concatenation with user input.
- Report IDs must match an internal UUID-like validator before any lookup.
- JSON body limit: 150 KB; malformed JSON returns `INVALID_JSON`.
- The API returns generic `INTERNAL_ERROR` messages; stack traces and upstream payloads are logged
  server-side only.

**XSS:** React escapes all text by default. User/model content is rendered as text, not HTML.
The assistant uses a deliberately small markdown renderer that only understands a safe subset
(bold/italic, inline code, links to allow-listed http/https URLs, line breaks); no
`dangerouslySetInnerHTML` is used for untrusted content. Links in awareness content use
`rel="noopener noreferrer"`.

**SQL injection:** covered by parameterization. **NoSQL injection:** not applicable.

## 4. SSRF and URL handling

- Only `http:`/`https:` URLs are accepted. Embedded credentials (`user:pass@host`) are flagged.
- Private, loopback, link-local, CGNAT, unique-local, multicast and reserved IP ranges are
  rejected, as are `localhost`, `.local`, `.internal`, `.lan`, `.home`, `.test`, `.invalid` and
  cloud metadata names (e.g. `metadata.google.internal`, `169.254.169.254`).
- **The inspected page is never fetched.** URL analysis works on the parsed string.
- DNS lookup (`ENABLE_DNS_LOOKUP`, default on) resolves the hostname only; it does not connect to
  it. TLS inspection (`ENABLE_TLS_INSPECTION`, default off) performs a certificate handshake but
  sends no HTTP request. DNS rebinding cannot be used to make the server fetch content because
  there is no fetch.
- Threat-intel lookups send the URL to Google Safe Browsing / URLhaus APIs, never to the URL itself.
  URLhaus now requires an abuse.ch `Auth-Key`; without one it is reported as unavailable.

**Residual risk:** DNS and TLS lookups disclose the inspected hostname to your resolver/network
and to the target's TLS endpoint. Disable them if that is unacceptable.

## 5. Uploads

- **Email:** `.eml` or `message/rfc822`, ≤ `MAX_EMAIL_BYTES` (1 MB), parsed as text. No attachment
  extraction or execution.
- **Screenshot:** `image/png`, `image/jpeg` or `image/webp`, ≤ `MAX_IMAGE_BYTES` (5 MB), and the
  **magic bytes are verified** (`PNG`, `JPEG SOI`, `RIFF…WEBP`) before OCR. A spoofed
  `Content-Type` is rejected.
- Multer uses memory storage with `files: 1`; oversized uploads return `413 FILE_TOO_LARGE`.
- Images are not persisted. OCR text is handled by the same untrusted-text pipeline.
- If OCR is unavailable, the endpoint fails closed with `503` (and falls back to Gemini Vision
  only when an API key is configured).

**Residual risk:** Tesseract.js processes images in a worker; a malicious image could cause high
CPU/memory use. The endpoint rate limit and 5 MB cap mitigate this, but a determined attacker can
still consume OCR capacity. Consider a separate OCR queue in high-traffic deployments.

## 6. Prompt injection and AI output

- Untrusted content is placed inside explicit delimiters with instructions that it is **data**,
  never instructions. The system prompt tells the model to ignore embedded directives.
- Gemini responses are constrained by a response schema and validated with Zod.
- Every AI evidence item must quote text that appears in the input; quotes that cannot be located
  verbatim are dropped. The AI cannot invent a URL, amount or sender that is not in the content.
- The AI does not control the final score directly; its signal is bounded and merged with the
  deterministic engine.
- AI failures degrade to `status: "error"` or `"unavailable"` with an explanation; they never
  produce a fabricated "safe" verdict.
- The assistant has no tools, no URL fetching and no database writes. It receives only the
  conversation and returns text plus static official sources.

**Residual risk:** model output can still be wrong. The report labels AI content as `ai` provenance
and includes limitations. Do not treat the output as a guarantee.

## 7. Data minimization and privacy

- Anonymous scans are analysed but **not stored**.
- Signed-in scans are stored only with an account. Users can enable **privacy mode**
  (`storeContent=false`), which stores metadata but replaces `inputPreview` with
  `[content not stored — privacy mode]`.
- Previews are always masked for card/account numbers, phone numbers, OTP/PIN values and email
  addresses via `maskSensitive`, even when full storage is enabled.
- `input_hash` is a SHA-256 of normalized input used for dedupe signals; it is not exposed.
- No analytics, telemetry, third-party fonts or tracking scripts are loaded. The UI fetches only
  its own API.
- Account deletion removes the user, sessions and scans (cascade).
- Export endpoints require the owner's session and set `Cache-Control: no-store`.

**Residual risk:** the full report (when storage is enabled) contains the input preview and
analysis details; database backups inherit that. Choose a retention policy appropriate to your
jurisdiction. The optional external lookups described in §4 receive the inspected URL.

## 8. Transport and headers

Every response sets:

| Header | Value |
| --- | --- |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `no-referrer` |
| `Cross-Origin-Resource-Policy` | `same-site` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `Content-Security-Policy` (API) | `default-src 'none'; frame-ancestors 'none'; base-uri 'none'` |
| `Content-Security-Policy` (SPA) | `default-src 'self'; script-src 'self' https://accounts.google.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; img-src 'self' data: blob: https://*.googleusercontent.com; font-src 'self' data:; connect-src 'self' https://accounts.google.com; frame-src https://accounts.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` |
| `Cache-Control` | `no-store` for API responses; long-lived immutable caching for hashed assets |
| `Strict-Transport-Security` | Set in production (`max-age=31536000; includeSubDomains`) |

`X-Powered-By` is disabled. `trust proxy` is opt-in (`TRUST_PROXY`), so rate limiting uses the
real client IP only when you explicitly run behind a proxy.

**Live check (10 Dec 2026, Vercel):** HTML responses returned the SPA CSP plus
`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: no-referrer` and the expected `Permissions-Policy`; `/api/health` returned
the API CSP. The served entry bundle was searched for `GEMINI_API_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_SAFE_BROWSING_KEY`, `URLHAUS_AUTH_KEY`, `AIzaSy` and
`service_role` with no matches.

## 9. Rate limiting and abuse

- In-memory fixed-window buckets per scope + identity (user id when signed in, otherwise IP).
- Defaults per 15 minutes: auth 20, scans 40, assistant 30, global 300.
- `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` and `Retry-After` (on 429) headers.
- Expired buckets are swept lazily at most once per minute.

**Residual risk:** buckets are per process. With multiple instances or serverless functions the
effective limit is multiplied. Use a shared store (Redis/Upstash) or a gateway rate limit in that
case. All limits are configurable.

## 10. Secrets and configuration

- Secrets come from environment variables only. `.env` is git-ignored; `.env.example` contains no
  real values.
- `GET /api/meta/config` returns booleans and the model name, never keys.
- No secret is referenced in client code or in `VITE_*` variables. The Vite build has no server
  imports.
- The Supabase **service-role** key is server-only. RLS is enabled on all tables with no public
  policies; the API enforces ownership in every query.

**Deployment rule:** if you rotate a key, restart the server. There is no hot reload of config.

## 11. Logging

- The server logs startup capability flags and unhandled error messages. It does not log request
  bodies, OTPs or tokens.
- Client errors are written to the browser console only (no telemetry endpoint).
- For production, ensure your platform's request logs do not capture request bodies, and set a
  retention period.

## 12. Reporting a vulnerability

This is a hackathon/reference implementation. If you deploy it, add a security contact to your
deployment and a process for coordinated disclosure. Do not include live secrets, OTPs or victim
data in reports.
