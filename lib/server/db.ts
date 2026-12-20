import "server-only";
import { describeDatabase, openDb, parseDatabaseUrl, type Db } from "@/server/db/client";

/**
 * The app's one database connection (Plan C1), opened lazily from `DATABASE_URL` and kept
 * across hot reloads. null = not configured: public pages fall back to the repo data, the
 * admin refuses to run (fail closed).
 *
 * PGlite is single-process, so a production *build* (many workers) never opens it: cached
 * public getters use the repo data there and read the database at runtime.
 */
const g = globalThis as unknown as { __rdDb?: Promise<Db | null> };

export function databaseConfigured(): boolean {
  return parseDatabaseUrl(process.env.DATABASE_URL) !== null;
}

export function databaseLabel(): string {
  return describeDatabase(process.env.DATABASE_URL);
}

export async function getDb(): Promise<Db | null> {
  const parsed = parseDatabaseUrl(process.env.DATABASE_URL);
  if (!parsed) return null;
  if (parsed.kind === "pglite" && process.env.NEXT_PHASE === "phase-production-build") return null;
  g.__rdDb ??= openDb(process.env.DATABASE_URL as string, {
    production: process.env.NODE_ENV === "production",
    allowLocal: process.env.DB_LOCAL_VERIFY === "true",
  }).then((h) => h.db);
  return g.__rdDb;
}
