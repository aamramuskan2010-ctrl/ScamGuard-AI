# API reference

Base URL: `http://localhost:8787` (development). All routes are under `/api`.
Requests and responses are JSON unless noted. Authentication uses an httpOnly session cookie
(`sg_session`) set by register/login; a Bearer token is also accepted:
`Authorization: Bearer <token>` (the token is returned once at login/registration).

- **CSRF / origin:** state-changing requests from a browser must come from an origin in
  `CLIENT_ORIGIN` (or be same-origin). Requests with no `Origin` header (curl, server-to-server)
  are allowed.
- **Rate limits:** standard `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` headers.
  Exceeding a limit returns `429 RATE_LIMITED`.
- **Errors:** `{ "error": { "code": "CODE", "message": "…", "details"?: [...] } }`.

## Error codes (selection)

| HTTP | Code | Meaning |
| ---: | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid body/query; `details` lists fields |
| 401 | `AUTH_REQUIRED` | Missing/expired session |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password |
| 403 | `ORIGIN_REJECTED` | Cross-origin state change from an unlisted origin |
| 404 | `SCAN_NOT_FOUND`, `ARTICLE_NOT_FOUND`, `NOT_FOUND` | Missing resource |
| 409 | `EMAIL_IN_USE` | Registration conflict |
| 413 | `FILE_TOO_LARGE` | Upload exceeds the configured cap |
| 400 | `INVALID_FILE`, `INVALID_IMAGE` | Wrong upload type or magic bytes |
| 422 | `OCR_NO_TEXT` | No readable text in the screenshot |
| 429 | `RATE_LIMITED` | Too many requests |
| 503 | `OCR_DISABLED`, `OCR_UNAVAILABLE` | OCR off or its language data could not load |
| 504 | `OCR_TIMEOUT` | OCR exceeded 45 seconds |
| 400 | `UNSAFE_OR_INVALID_URL` | URL is malformed or resolves to a private/local address |

---

## Health and configuration

### `GET /api/health`

```json
{ "status": "ok", "service": "scamguard-ai", "time": "2026-01-01T00:00:00.000Z" }
```

### `GET /api/meta/config`

Capability flags only — never secrets.

```json
{
  "config": {
    "aiConfigured": false,
    "aiModel": "gemini-2.5-flash",
    "threatIntel": { "safeBrowsing": false, "urlhaus": true },
    "ocrEnabled": true,
    "dnsLookup": true,
    "tlsInspection": false,
    "dbDriver": "sqlite",
    "authMode": "local",
    "googleClientId": null
  }
}
```

`googleClientId` is the public OAuth client ID (safe to expose) or `null` when Google sign-in is
not configured. A non-null value means the sign-in page renders the real Google button.

---

## Authentication

### `POST /api/auth/register`

```json
{ "email": "asha@example.com", "password": "Str0ngPassw0rd", "name": "Asha", "locale": "en" }
```

`201` → `{ user, token, expiresAt }` plus `Set-Cookie: sg_session=…; HttpOnly; SameSite=Lax; Path=/`.
Password: 8–200 chars, at least one letter and one number. Duplicate email → `409 EMAIL_IN_USE`.

### `POST /api/auth/login`

```json
{ "email": "asha@example.com", "password": "Str0ngPassw0rd" }
```

`200` → `{ user, token, expiresAt }`. Wrong password → `401 INVALID_CREDENTIALS`.
Both register and login are rate-limited (`RL_AUTH` per 15 minutes per IP).

### `POST /api/auth/google`

```json
{ "credential": "<Google ID token from Google Identity Services>", "locale": "en" }
```

`200` → `{ user, token, expiresAt }` plus the session cookie. The server verifies the token with
Google, pins the audience to `GOOGLE_CLIENT_ID`, requires `email_verified`, and creates the account
on first sign-in. Without `GOOGLE_CLIENT_ID` the endpoint returns
`503 GOOGLE_NOT_CONFIGURED` (the UI shows "Not configured" and never fakes a session). An invalid
or expired token → `401 GOOGLE_TOKEN_INVALID`.

### `POST /api/auth/logout`

Revokes the current session and clears the cookie. `200 { "ok": true }`.

### `GET /api/auth/me` 🔒

`200 { "user": { id, email, name, locale, storeContent, createdAt } }`.

### `PATCH /api/auth/me` 🔒

```json
{ "name": "Asha K", "locale": "hi", "storeContent": false }
```

All fields optional. `storeContent=false` stores future reports without the input preview/content.

### `DELETE /api/auth/me` 🔒

Deletes the account, its sessions and all stored scans. `200 { ok: true, message }`.

---

## Scans

All scan endpoints accept an optional `language` (`en` | `hi` | `te`) that forces the output
language. Without it, the language is detected (including Romanized Hindi/Telugu).
`enableAi: false` disables the optional AI layer for that request. Signed-in scans are persisted;
anonymous scans are analysed but not stored. All scans are rate-limited (`RL_SCAN`).

Every endpoint returns `{ "report": AnalysisReport }` with HTTP 200.

### `POST /api/scans/message`

```json
{
  "text": "URGENT: your account will be blocked. Share the OTP and UPI PIN at http://sbi-kyc-verify.xyz/update",
  "language": "en",
  "enableAi": true,
  "channel": "sms"
}
```

`text` 2–14,000 characters (the engine truncates at `MAX_INPUT_CHARS`).

### `POST /api/scans/url`

```json
{ "text": "https://example.com/login", "language": "en" }
```

Private, localhost, link-local and cloud-metadata hosts are rejected with
`400 UNSAFE_OR_INVALID_URL`. The page is never fetched. DNS/TLS are opt-in via environment.

### `POST /api/scans/offer`

```json
{ "text": "Guaranteed 3x returns in 30 days. Pay Rs 10,000 to UPI fastprofit@okaxis." }
```

Same schema as `/message`.

### `POST /api/scans/email`

JSON, raw email with headers:

```json
{
  "emailRaw": "From: \"Bank\" <alerts@lookalike.xyz>\r\nReply-To: recovery@other.top\r\nSubject: Blocked\r\n\r\nShare your OTP…",
  "language": "en"
}
```

Or multipart upload: field **`file`**, `.eml` / `message/rfc822`, ≤ 1 MB (`MAX_EMAIL_BYTES`).

### `POST /api/scans/screenshot`

Multipart, field **`image`**, PNG/JPEG/WebP, ≤ 5 MB (`MAX_IMAGE_BYTES`). Magic bytes are verified
after upload. The image is not stored. If OCR is disabled or cannot start, the response is a
clear `503`; when `GEMINI_API_KEY` is set, Gemini Vision is tried as a transcription fallback.

---

## History (authenticated)

### `GET /api/history`

Query: `q` (≤ 120 chars), `kind` (`message|url|email|offer|screenshot`), `risk`
(`low|medium|high|critical`), `page` (default 1), `pageSize` (1–50, default 10).

```json
{
  "items": [
    {
      "id": "3f1c…",
      "kind": "message",
      "riskScore": 91,
      "riskLevel": "critical",
      "verdict": "Likely phishing",
      "preview": "URGENT: your account … [code redacted]",
      "language": "en",
      "aiStatus": "unavailable",
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 10,
  "pages": 1
}
```

### `GET /api/history/stats`

Aggregates up to the latest 5,000 scans for the user: totals, by kind, by risk level, recent
trend and top techniques. Empty accounts get `isEmpty: true` and zeroed counters (the UI shows
an honest empty state).

### `GET /api/history/:id`

Returns `{ report }`. Only the owner can read it (`404` otherwise).

### `DELETE /api/history/:id` · `DELETE /api/history`

Delete one report (`{ ok: true }`) or all (`{ ok: true, removed: n }`).

### `GET /api/history/:id/export/json` · `/export/pdf`

Authenticated downloads with `Content-Disposition`. JSON is the full report; PDF is a styled
report. Hindi/Telugu glyphs in PDFs require `PDF_FONT_PATH` pointing to a Unicode TTF.

> Export links are plain URLs opened by the browser, so they rely on the session cookie.
> If you use `VITE_API_BASE` cross-origin, cookies must be accepted for that origin.

---

## Assistant

### `POST /api/assistant`

```json
{
  "messages": [
    { "role": "user", "content": "I shared an OTP and money left my account. What now?" }
  ],
  "locale": "en"
}
```

1–20 messages, each ≤ 4,000 chars; `locale` is `en|hi|te`. Response:

```json
{
  "reply": "…",
  "mode": "guided",
  "sources": [{ "label": "National Cyber Crime Reporting Portal", "url": "https://cybercrime.gov.in" }],
  "disclaimer": "…"
}
```

`mode` is `ai` only when Gemini is configured and the call succeeds; otherwise `guided`.
`disclaimer` and sources are always present. Rate-limited (`RL_ASSISTANT`).

---

## Education / awareness

### `GET /api/education`

```json
{
  "categories": [{ "id": "phishing", "name": "Phishing", "description": "…", "redFlags": ["…"], "icon": "link" }],
  "articles": [{ "id": "phishing-basics", "title": "…", "category": "Phishing", "readMinutes": 4, "summary": "…" }],
  "quiz": [{ "id": "q1", "question": "…", "options": ["…"], "correctIndex": 1, "explanation": "…", "category": "…" }],
  "checklist": ["…"],
  "stats": [{ "label": "…", "figure": "…", "source": "…", "year": "2024", "url": "https://…" }],
  "links": [{ "label": "…", "url": "https://…", "note": "…" }]
}
```

### `GET /api/education/articles/:id`

`{ article }` with `sections: [{ heading, body }]` and `takeaways: string[]`. Unknown id → `404`.

All awareness statistics and links cite their source: official Indian government/regulator
portals and named international reports. External URLs open in a new tab with `rel="noopener noreferrer"`.
