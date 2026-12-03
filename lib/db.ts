import "server-only";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { dataDir } from "./env";

const globalForDb = globalThis as unknown as { __hauntDb?: DatabaseSync };

/** Shared SQLite handle. Survives dev hot reloads via globalThis. */
export function db(): DatabaseSync {
  if (globalForDb.__hauntDb) return globalForDb.__hauntDb;
  const dir = dataDir();
  fs.mkdirSync(dir, { recursive: true });
  const handle = new DatabaseSync(path.join(dir, "haunt.db"));
  handle.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  globalForDb.__hauntDb = handle;
  return handle;
}

const APP_MIGRATIONS: { id: string; sql: string }[] = [
  {
    id: "001_app_tables",
    sql: `
      CREATE TABLE IF NOT EXISTS user_settings (
        user_id TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS runs (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        url TEXT NOT NULL,
        goal TEXT NOT NULL,
        status TEXT NOT NULL,
        options TEXT NOT NULL,
        ghosts TEXT NOT NULL,
        report TEXT,
        error TEXT,
        created_at INTEGER NOT NULL,
        finished_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS runs_user_idx ON runs (user_id, created_at DESC);
      CREATE TABLE IF NOT EXISTS run_events (
        seq INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
        ghost_id TEXT,
        type TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS run_events_run_idx ON run_events (run_id, seq);
      CREATE TABLE IF NOT EXISTS interviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
        ghost_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
    `,
  },
];

/** Applies Haunt's own tables (auth tables are handled by Better Auth's migrator). */
export function migrateAppTables(): string[] {
  const handle = db();
  handle.exec(
    "CREATE TABLE IF NOT EXISTS app_migrations (id TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)",
  );
  const applied = new Set(
    (handle.prepare("SELECT id FROM app_migrations").all() as { id: string }[]).map((r) => r.id),
  );
  const ran: string[] = [];
  for (const m of APP_MIGRATIONS) {
    if (applied.has(m.id)) continue;
    handle.exec("BEGIN");
    try {
      handle.exec(m.sql);
      handle.prepare("INSERT INTO app_migrations (id, applied_at) VALUES (?, ?)").run(m.id, Date.now());
      handle.exec("COMMIT");
      ran.push(m.id);
    } catch (err) {
      handle.exec("ROLLBACK");
      throw new Error(`App migration ${m.id} failed: ${(err as Error).message}`);
    }
  }
  return ran;
}
