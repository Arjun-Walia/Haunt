import "server-only";
import { getMigrations } from "better-auth/db/migration";
import { authOptions } from "./auth";
import { migrateAppTables } from "./db";

const globalForMigrate = globalThis as unknown as { __hauntMigrated?: Promise<void> };

async function migrateOnce(): Promise<void> {
  const { runMigrations, toBeCreated, toBeAdded } = await getMigrations(authOptions());
  if (toBeCreated.length || toBeAdded.length) await runMigrations();
  await migrateAppTables();
}

async function run(): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await migrateOnce();
      break;
    } catch (err) {
      // Serverless cold starts migrate at the same moment; the loser retries and finds the tables made.
      if (attempt >= 4 || !/already exists|duplicate key/i.test((err as Error).message)) throw err;
      await new Promise((resolve) => setTimeout(resolve, 300 * attempt + Math.random() * 300));
    }
  }
  const { markInterruptedRuns } = await import("./runs/store");
  await markInterruptedRuns();
}

/** Brings the auth + app schema up to date. Safe to call many times; runs once per process. */
export function ensureMigrated(): Promise<void> {
  globalForMigrate.__hauntMigrated ??= run().catch((err: unknown) => {
    globalForMigrate.__hauntMigrated = undefined;
    throw err;
  });
  return globalForMigrate.__hauntMigrated;
}
