---
status: accepted
date: 2026-12-03
tags: [adr, security]
---
# ADR-002 Auth and storage

**Auth:** Better Auth 1.7. Email + password always on (can be closed with `HAUNT_SIGNUPS_ENABLED=false`); GitHub and Google appear only when their client id + secret are in `.env.local`.

**Database:** SQLite through Node 24's built-in `node:sqlite` (`DatabaseSync`). Better Auth's Kysely adapter accepts it directly, so there is no native module to compile on Windows. File: `$HAUNT_DATA_DIR/haunt.db`. Migrations run automatically on server start (`instrumentation.ts`) and by hand with `npm run db:migrate`.

**Per-user settings:** one row per user in `user_settings`, the JSON blob encrypted with AES-256-GCM (`lib/crypto.ts`). API keys never go back to the browser: the client only sees `•••• last4`. An empty key field on save means "keep what is stored".

**Screenshots:** PNG/JPEG files under `$HAUNT_DATA_DIR/runs/<runId>/`, served only through an authenticated route that checks run ownership.

Related: [[ADR-001 Stack]], [[Architecture/Overview]]
