# Deployment guide

The app is a single Node process: an Express API that, in production, also serves the built
React SPA from `client/dist`. Storage is SQLite by default (one file on a persistent disk) or
Supabase/Postgres. Everything except Node and npm is optional; without API keys the app runs
on the deterministic engine and reports integrations as unavailable.

> This document describes how to deploy. No deployment is performed for you, and no hosted URL
> is implied. You need your own hosting account and, optionally, your own API keys.

---

## 0. Production checklist

- [ ] Node.js ≥ 22.5 (24/26 recommended), or use the provided Dockerfile.
- [ ] Build both packages: `npm run build` (server `dist/` + client `dist/`).
- [ ] `NODE_ENV=production`.
- [ ] `CLIENT_ORIGIN` set to your real browser origin (comma-separated if several).
- [ ] `TRUST_PROXY=true` when behind Render/Fly/nginx/Cloudflare.
- [ ] `SECURE_COOKIES=true` when served over HTTPS (default in production).
- [ ] `DATA_DIR` on a **persistent** volume; back up `scamguard.db`, `-wal`, `-shm`.
- [ ] Only one instance when using SQLite; use Supabase for horizontal scaling.
- [ ] Secrets (Gemini, Safe Browsing, Supabase service role) set as environment variables, never
      in `VITE_*` or the repository.
- [ ] Add a retention policy appropriate to your jurisdiction; scan content is sensitive.
- [ ] Verify `GET /api/health` and `/api/meta/config` after deploy.
- [ ] Put a TLS-terminating proxy or the platform's HTTPS in front; never serve auth over plain HTTP.

---

## 1. Build locally and run in production mode

```bash
npm run install:all
npm run build

# macOS/Linux
NODE_ENV=production DATA_DIR=./data PORT=8787 npm start

# Windows PowerShell
$env:NODE_ENV="production"; $env:DATA_DIR=".\data"; $env:PORT="8787"; npm start
```

Open http://localhost:8787 — the server serves the SPA and the API on the same origin, so the
default cookie and CSP configuration works without CORS changes.

If `client/dist` is missing, the server still starts and serves the API only; every non-API route
returns JSON 404. Build the client before starting production.

---

## 2. Docker

The provided multi-stage [`Dockerfile`](../Dockerfile) builds the server and client, installs
production dependencies only, drops to the non-root `node` user and stores data in `/data`.

```bash
docker build -t scamguard-ai .
docker run --rm -p 8787:8787 \
  -e NODE_ENV=production \
  -e CLIENT_ORIGIN=http://localhost:8787 \
  -v scamguard-data:/data \
  scamguard-ai
```

Optional integrations:

```bash
docker run --rm -p 8787:8787 \
  -e NODE_ENV=production \
  -e CLIENT_ORIGIN=https://scamguard.example.com \
  -e SECURE_COOKIES=true \
  -e TRUST_PROXY=true \
  -e GEMINI_API_KEY=... \
  -e GOOGLE_SAFE_BROWSING_KEY=... \
  -v scamguard-data:/data \
  scamguard-ai
```

Notes:

- The volume must be writable by the `node` user (the image creates `/data` with the right owner).
- OCR downloads Tesseract language data on first use; give the container outbound network if you
  enable screenshots, or pre-bake the data into the image.
- Set `PDF_FONT_PATH` and add a Unicode font to the image if you need Devanagari/Telugu PDFs.

---

## 3. Render (Docker + persistent disk)

[`render.yaml`](../render.yaml) is a starting point:

```yaml
services:
  - type: web
    name: scamguard-ai
    runtime: docker
    plan: starter
    healthCheckPath: /api/health
    envVars:
      - key: NODE_ENV
        value: production
      - key: DATA_DIR
        value: /data
      - key: TRUST_PROXY
        value: "true"
      - key: SECURE_COOKIES
        value: "true"
      - key: CLIENT_ORIGIN
        sync: false
    disk:
      name: scamguard-data
      mountPath: /data
      sizeGB: 1
```

1. Create a **Web Service** from the repository and choose **Docker**.
2. Set `CLIENT_ORIGIN` to the service URL Render gives you (e.g. `https://scamguard-ai.onrender.com`).
3. Add the disk (Render requires a paid instance type for disks).
4. Add optional keys as secret environment variables.
5. Deploy, then check `/api/health` and sign in.

Render injects `PORT`; the app reads it automatically. Keep the service at **one instance** with
SQLite. If you need multiple instances, switch to Supabase (section 5).

---

## 4. Split hosting (static frontend + API)

Use this when you want the SPA on a CDN (Netlify, Vercel, Cloudflare Pages, S3+CloudFront).

1. Build the client with the API base URL baked in:

   ```bash
   echo "VITE_API_BASE=https://api.example.com" > client/.env.production
   npm run build
   ```

2. Publish `client/dist` as a static site. Configure an SPA fallback so unknown paths serve
   `index.html`.
3. Run the server with `CLIENT_ORIGIN=https://app.example.com` and `SECURE_COOKIES=true`.
4. Make sure the API is on HTTPS and that the browser accepts the session cookie for the API
   origin. Cross-site cookies require `SameSite=None; Secure`, which this app does **not** set:
   the default is `SameSite=Lax`, intended for same-site hosting. If you must split across
   unrelated domains, either proxy `/api` through the frontend origin (recommended) or change
   the cookie policy in `server/src/services/auth.ts` knowingly.
5. Export links (`/api/history/:id/export/*`) are opened by the browser and rely on the cookie;
   cross-origin setups must allow the cookie for the API origin.

Recommended and simplest: keep SPA and API on the same origin via a reverse proxy.

---

## 5. Supabase instead of SQLite

1. Create a Supabase project.
2. Run the migration in [`DATABASE.md`](./DATABASE.md) in the SQL editor. It enables RLS with no
   public policies.
3. Set `DB_DRIVER=supabase`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`.
4. Restart the server. `GET /api/meta/config` should report `"dbDriver": "supabase"`.

The service-role key is server-only. Never ship it to the browser. This mode allows multiple
instances, but rate limits remain per process (use a gateway rate limit if that matters).

---

## 6. Environment reference

See [`.env.example`](../.env.example) for the full list. Minimum for a public deployment:

| Variable | Example | Why |
| --- | --- | --- |
| `NODE_ENV` | `production` | Enables the SPA server and secure cookie default |
| `PORT` | `8787` | Platform-provided on Render; otherwise choose a port |
| `CLIENT_ORIGIN` | `https://scamguard.example.com` | CORS + CSRF origin allow-list |
| `DATA_DIR` | `/data` | Persistent SQLite location |
| `TRUST_PROXY` | `true` | Real client IP behind a proxy (correct rate limiting) |
| `SECURE_COOKIES` | `true` | HTTPS-only session cookie |
| `GEMINI_API_KEY` | — | AI interpretation + assistant AI mode (optional) |
| `GOOGLE_SAFE_BROWSING_KEY` | — | Safe Browsing lookups (optional) |
| `ENABLE_URLHAUS` | `true` | Enable URLhaus; requires `URLHAUS_AUTH_KEY` and sends URLs to abuse.ch |
| `URLHAUS_AUTH_KEY` | — | abuse.ch Auth-Key for URLhaus (optional; unavailable without it) |
| `ENABLE_DNS_LOOKUP` | `true` | DNS-only check of inspected hosts |
| `ENABLE_TLS_INSPECTION` | `false` | Certificate handshake; no HTTP request |
| `ENABLE_OCR` | `true` | Screenshot scanning |

After changing env values, restart the process; config is read once at startup.

---

## 7. Persistence, backups and retention

- SQLite: back up `<DATA_DIR>/scamguard.db` **and** its `-wal`/`-shm` companions, or take a
  filesystem snapshot. Copying only the `.db` while WAL is active can lose recent writes.
- Restore by stopping the instance, replacing the files, and starting it again.
- Scan history is sensitive. Set a retention period and delete old rows, or let users use
  "clear history" / privacy mode. There is no automatic expiry job.
- Account deletion removes the user, sessions and scans.
- Supabase: use the built-in backups/PITR of your plan.

---

## 8. Observability

- Health: `GET /api/health` (no auth) — use it for platform health checks.
- Capabilities: `GET /api/meta/config` — confirm AI/intel/OCR flags match the environment.
- The process logs startup flags and unexpected error messages, never request bodies or tokens.
- Add an error tracker at the process level if needed. Do not log raw scan content.
- Watch disk usage on the SQLite volume and OCR timeouts under load.

---

## 9. Scaling notes

- SQLite is single-writer and single-node. Run one instance. For more, migrate to Supabase.
- Rate limits are in-memory per process. With multiple instances the effective limit is
  multiplied; enforce limits at the proxy too (Cloudflare, nginx `limit_req`, API gateway).
- OCR is CPU-heavy in a worker; isolate or queue it for high traffic.
- The API is stateless apart from the session cookie and DB, so it scales horizontally with a
  shared database.

---

## 10. Rollback

1. Keep the previous container image or release tagged.
2. Roll back the app first; schema changes are additive and backward compatible in the provided
   migrations (no destructive column changes).
3. Restore the database only if data was corrupted; prefer forward fixes.
4. Verify `/api/health`, sign-in, one scan and one history read after rollback.

---

## 11. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `/` returns JSON 404 | Client not built or `client/dist` missing; run `npm run build`. |
| Login works in dev, not in prod | HTTPS + `SECURE_COOKIES` mismatch, or `CLIENT_ORIGIN` wrong. Check the cookie in devtools. |
| `ORIGIN_REJECTED` on POST | `CLIENT_ORIGIN` does not include the browser origin. |
| Rate limits hit too early / never | `TRUST_PROXY` wrong, or multiple instances each with their own counters. |
| `node:sqlite` missing | Node too old; use the Docker image or Node 24/26. |
| Data disappears after redeploy | `DATA_DIR` not on a persistent disk, or only the `.db` file was copied. |
| Screenshots return `503 OCR_UNAVAILABLE` | Container has no network for Tesseract language data; pre-bake or disable OCR. |
| AI always `unavailable` | `GEMINI_API_KEY` missing/invalid; restart after setting it. Check server logs. |
| Hindi/Telugu PDF shows boxes | Set `PDF_FONT_PATH` to a Unicode TTF available inside the image. |

India: if a user lost money, they should contact their bank immediately, then report at
[cybercrime.gov.in](https://cybercrime.gov.in) or call **1930**.
