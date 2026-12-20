/**
 * Applies pending migrations (Plan C1). Run: `node scripts/db-migrate.ts` (Node ≥ 23.6) with
 * DATABASE_URL set. It first says which database it will touch (database-safety: environment
 * first). A remote database needs `--confirm=<host>`: in production this runs from the
 * deploy pipeline after a fresh backup (docs/runbooks/database.md), never by hand on a whim.
 * Forward-only: there is no reset, drop or seed command.
 */
import { describeDatabase, openDb, parseDatabaseUrl } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";

const url = process.env.DATABASE_URL;
const parsed = parseDatabaseUrl(url);
console.log(`Target: ${describeDatabase(url)}`);
if (!parsed) process.exit(1);
if (parsed.kind === "postgres") {
  const host = new URL(parsed.target).hostname;
  const local = host === "localhost" || host === "127.0.0.1";
  if (!local && !process.argv.includes(`--confirm=${host}`)) {
    console.error(`Refusing to migrate a remote database. Re-run with --confirm=${host} after taking a backup.`);
    process.exit(1);
  }
}
const handle = await openDb(url as string, { production: false });
try {
  await runMigrations(handle);
  console.log("Migrations applied.");
} finally {
  await handle.close();
}
