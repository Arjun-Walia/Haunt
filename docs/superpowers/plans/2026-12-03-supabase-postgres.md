# Supabase Postgres — design and plan

## Why

Haunt stored everything in a local SQLite file. On Vercel that file lives in
`/tmp`, which is per-instance and wiped, so accounts, settings and runs vanish.
Moving to a hosted Postgres (Supabase) makes them persist.

## Decisions

- **Postgres only.** `DATABASE_URL` is required everywhere, local dev included
  (a shared Supabase project or any local Postgres). One SQL dialect, no
  SQLite fallback to keep in sync.
- Driver: `pg` (`Pool`). Better Auth takes the same pool directly and runs its
  own migrations on it.
- Use Supabase's **transaction pooler** URL (port 6543) on Vercel. `pg` sends
  unnamed statements, which work through the pooler.
- `BIGINT` columns (ms timestamps, counts) are parsed to JS numbers with
  `pg.types.setTypeParser(20, Number)`; ms timestamps stay well inside 2^53.
- JSON payloads stay `TEXT`, as before. No schema redesign.
- Data functions in `lib/runs/store.ts`, `lib/settings.ts`,
  `lib/runs/interview.ts` become `async`; every caller awaits them.
- Screenshots and the AI response cache stay on disk under `HAUNT_DATA_DIR`
  (out of scope; they'd need Supabase Storage).

## Non-goals

- Making ghost runs work on Vercel (needs Chromium; separate hosting problem).
- Migrating existing local SQLite data.

## Tasks

1. `lib/db.ts`: `pool()` singleton from `DATABASE_URL` (`ssl` on for non-local
   hosts), `query<T>(text, params)` helper, Postgres version of
   `001_app_tables` (`BIGSERIAL` for `run_events.seq` / `interviews.id`,
   `BIGINT` timestamps), async `migrateAppTables()` in a transaction on one
   client. `lib/env.ts`: required `DATABASE_URL`. `lib/auth.ts`: `database: pool()`.
2. Rewrite the ~15 queries with `$n` placeholders; `appendEvent` uses
   `RETURNING seq`; `deleteRun` uses `rowCount`; `userStats` casts `SUM(...)::int`.
3. Await the async functions in every caller (pages, API routes, orchestrator,
   reporter, interview, migrate).
4. `npm run typecheck`, `npm run lint`, `next build`.
5. Local check against Supabase: sign up, sign in, save settings, mock run,
   report, interview history; restart the server and confirm data is still there.
6. Add `DATABASE_URL` to Vercel (Secret, Production), redeploy, sign up on the
   live site, sign in again after a redeploy.
