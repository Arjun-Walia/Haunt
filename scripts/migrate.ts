/** npm run db:migrate — creates/updates the auth and app tables in $HAUNT_DATA_DIR/haunt.db. */
async function main(): Promise<void> {
  const { ensureMigrated } = await import("../lib/migrate");
  await ensureMigrated();
  console.log("Database is up to date.");
}

main().catch((err: unknown) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
