/** npm run db:migrate — creates/updates the auth and app tables in the Postgres database at $DATABASE_URL. */
async function main(): Promise<void> {
  const { ensureMigrated } = await import("../lib/migrate");
  await ensureMigrated();
  await (await import("../lib/db")).pool().end();
  console.log("Database is up to date.");
}

main().catch((err: unknown) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
