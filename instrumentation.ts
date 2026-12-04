export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Without a database the public pages (landing film, playground) still render; auth and runs need it.
  if (!process.env.DATABASE_URL) {
    console.warn("[haunt] DATABASE_URL is not set: skipping migrations. Sign-in and runs will fail until it is. See .env.example.");
    return;
  }
  const { ensureMigrated } = await import("./lib/migrate");
  await ensureMigrated();
}
