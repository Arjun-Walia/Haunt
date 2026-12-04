import "server-only";
import pg from "pg";
import { env } from "./env";

// BIGINT (ms timestamps, COUNT) as JS numbers; values stay far below 2^53.
pg.types.setTypeParser(20, Number);

const globalForDb = globalThis as unknown as { __hauntPool?: pg.Pool };

/** Shared Postgres pool. Survives dev hot reloads via globalThis. */
export function pool(): pg.Pool {
  if (globalForDb.__hauntPool) return globalForDb.__hauntPool;
  const url = env().DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");
  const isLocal = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url);
  // shortcut: hosted DBs get TLS without CA verification; add sslmode=verify-full&sslrootcert=<ca.crt> to DATABASE_URL to verify.
  const handle = new pg.Pool({ connectionString: url, ssl: isLocal ? undefined : { rejectUnauthorized: false } });
  globalForDb.__hauntPool = handle;
  return handle;
}

/** Runs one parameterised statement ($1, $2, …) and returns its rows. */
export async function query<T>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await pool().query(text, params)).rows as T[];
}

const APP_MIGRATIONS: { id: string; sql: string }[] = [
  {
    id: "001_app_tables",
    sql: `
      CREATE TABLE IF NOT EXISTS user_settings (
        user_id TEXT PRIMARY KEY,
        payload TEXT NOT NULL,
        updated_at BIGINT NOT NULL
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
        created_at BIGINT NOT NULL,
        finished_at BIGINT
      );
      CREATE INDEX IF NOT EXISTS runs_user_idx ON runs (user_id, created_at DESC);
      CREATE TABLE IF NOT EXISTS run_events (
        seq BIGSERIAL PRIMARY KEY,
        run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
        ghost_id TEXT,
        type TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at BIGINT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS run_events_run_idx ON run_events (run_id, seq);
      CREATE TABLE IF NOT EXISTS interviews (
        id BIGSERIAL PRIMARY KEY,
        run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
        ghost_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at BIGINT NOT NULL
      );
    `,
  },
];

/** Applies Haunt's own tables (auth tables are handled by Better Auth's migrator). */
export async function migrateAppTables(): Promise<string[]> {
  const client = await pool().connect();
  try {
    await client.query("CREATE TABLE IF NOT EXISTS app_migrations (id TEXT PRIMARY KEY, applied_at BIGINT NOT NULL)");
    const applied = new Set((await client.query<{ id: string }>("SELECT id FROM app_migrations")).rows.map((r) => r.id));
    const ran: string[] = [];
    for (const m of APP_MIGRATIONS) {
      if (applied.has(m.id)) continue;
      await client.query("BEGIN");
      try {
        await client.query(m.sql);
        await client.query("INSERT INTO app_migrations (id, applied_at) VALUES ($1, $2)", [m.id, Date.now()]);
        await client.query("COMMIT");
        ran.push(m.id);
      } catch (err) {
        await client.query("ROLLBACK");
        throw new Error(`App migration ${m.id} failed: ${(err as Error).message}`);
      }
    }
    return ran;
  } finally {
    client.release();
  }
}
