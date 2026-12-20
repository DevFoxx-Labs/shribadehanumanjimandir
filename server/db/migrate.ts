/**
 * Applies server/db/migrations in order (forward only; drizzle records each in
 * drizzle.__drizzle_migrations). Used by scripts/db-migrate.ts and the tests: one code path.
 */
import { fileURLToPath } from "node:url";
import type { DbHandle } from "./client.ts";

export const migrationsFolder = fileURLToPath(new URL("./migrations", import.meta.url));

export async function runMigrations(handle: DbHandle): Promise<void> {
  if (handle.kind === "pglite") {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    await migrate(handle.db as never, { migrationsFolder });
  } else {
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    await migrate(handle.db as never, { migrationsFolder });
  }
}
