# Database schema

Two interchangeable drivers are supported:

- **SQLite** (default) via Node's built-in `node:sqlite`. Zero setup; one file per deployment.
- **Supabase / PostgreSQL** via `@supabase/supabase-js` with the service-role key.

Set `DB_DRIVER=sqlite|supabase`. The schema below is created automatically for SQLite on first
start. For Supabase, run the migration once in the SQL editor.

> The API enforces ownership on every query (`user_id` is always part of the filter). The
> Supabase service-role key bypasses RLS, so never expose it to the browser. Keep RLS enabled
> with no public policies; only the server uses this key.

---

## SQLite DDL (created automatically)

```sql
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT UNIQUE NOT NULL,          -- lower-cased, validated
  password_hash TEXT NOT NULL,                 -- scrypt$N$r$p$salt$hash
  name          TEXT NOT NULL,
  locale        TEXT NOT NULL DEFAULT 'en',    -- en | hi | te
  store_content INTEGER NOT NULL DEFAULT 1,    -- 0 = privacy mode
  created_at    TEXT NOT NULL                  -- ISO-8601 UTC
);

CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,             -- SHA-256 of the opaque token
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);

CREATE TABLE IF NOT EXISTS scans (
  id             TEXT PRIMARY KEY,             -- report UUID
  user_id        TEXT REFERENCES users(id) ON DELETE CASCADE,
  kind           TEXT NOT NULL,                -- message | url | email | offer | screenshot
  input_hash     TEXT NOT NULL,                -- SHA-256 of normalized input (dedupe signal)
  input_preview  TEXT NOT NULL DEFAULT '',     -- masked preview, or privacy-mode marker
  risk_score     INTEGER NOT NULL,             -- 0..100
  risk_level     TEXT NOT NULL,                -- low | medium | high | critical
  verdict        TEXT NOT NULL,
  language       TEXT NOT NULL,                -- output language: en | hi | te
  ai_status      TEXT NOT NULL,                -- used | unavailable | error | disabled
  techniques_json TEXT NOT NULL DEFAULT '[]',  -- JSON array of { name }
  report_json    TEXT NOT NULL,                -- full AnalysisReport
  created_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scans_user_created ON scans(user_id, created_at DESC);
```

The SQLite file lives at `<DATA_DIR>/scamguard.db` (default `server/data/scamguard.db`).
WAL mode creates `-wal` and `-shm` companions — back up all three or use a snapshot.

### Notes

- `input_hash` is stored for every scan but is not currently exposed by the API.
- Anonymous scans are **not** inserted (`user_id` is required by the API's persistence path).
- Privacy mode (`store_content = 0`) stores a report whose `inputPreview` is replaced with
  `[content not stored — privacy mode]`; metadata (score/level/techniques) remains.
- Previews are always masked for card/account numbers, phone numbers, OTP/PIN values and emails,
  even when content storage is enabled.
- Deleting a user cascades sessions and scans (`ON DELETE CASCADE`) in both drivers.

---

## Supabase / PostgreSQL migration

Run once in **SQL Editor**. This mirrors the SQLite columns using native types.

```sql
-- Users ---------------------------------------------------------------------
create table if not exists public.users (
  id            text primary key,
  email         text unique not null,
  password_hash text not null,
  name          text not null,
  locale        text not null default 'en',
  store_content boolean not null default true,
  created_at    timestamptz not null default now()
);

-- Sessions ------------------------------------------------------------------
create table if not exists public.sessions (
  id         text primary key,
  user_id    text not null references public.users(id) on delete cascade,
  token_hash text unique not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_sessions_token on public.sessions (token_hash);
create index if not exists idx_sessions_user on public.sessions (user_id);
create index if not exists idx_sessions_expires on public.sessions (expires_at);

-- Scans ---------------------------------------------------------------------
create table if not exists public.scans (
  id              text primary key,
  user_id         text references public.users(id) on delete cascade,
  kind            text not null check (kind in ('message','url','email','offer','screenshot')),
  input_hash      text not null,
  input_preview   text not null default '',
  risk_score      integer not null check (risk_score between 0 and 100),
  risk_level      text not null check (risk_level in ('low','medium','high','critical')),
  verdict         text not null,
  language        text not null check (language in ('en','hi','te')),
  ai_status       text not null check (ai_status in ('used','unavailable','error','disabled')),
  techniques_json jsonb not null default '[]'::jsonb,
  report_json     jsonb not null,
  created_at      timestamptz not null default now()
);
create index if not exists idx_scans_user_created on public.scans (user_id, created_at desc);

-- Lock the tables down: only the server's service-role key may touch them.
alter table public.users      enable row level security;
alter table public.sessions   enable row level security;
alter table public.scans      enable row level security;
-- No policies are created on purpose: anon/authenticated keys get no access.
```

The server sends ISO strings for timestamps, which Postgres accepts for `timestamptz`.
`techniques_json` is sent as a JSON array and `report_json` as an object; Supabase stores them in
`jsonb` natively (the SQLite driver serializes them as TEXT).

### Optional maintenance

```sql
-- Expired sessions are also cleaned opportunistically by the server.
delete from public.sessions where expires_at < now();

-- Aggregated statistics read at most the latest 5,000 scans per user in the app layer.
-- For larger accounts, add a covering index:
create index if not exists idx_scans_user_created_kind
  on public.scans (user_id, created_at desc) include (kind, risk_score, risk_level);
```

---

## Retention and deletion

| Action | Effect |
| --- | --- |
| Delete one report | `DELETE /api/history/:id` removes that row only |
| Clear history | `DELETE /api/history` removes all rows for the signed-in user |
| Delete account | `DELETE /api/auth/me` removes the session, then the user; cascades sessions/scans |
| Logout | Removes the session row only |

There is no background retention job. If your policy requires automatic expiry, schedule:

```sql
delete from public.scans
where user_id is null and created_at < now() - interval '30 days';
```

(Currently no anonymous scans are persisted, so this is only future-proofing.)
