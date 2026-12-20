import { defineConfig } from "drizzle-kit";

/**
 * Migration generation only (`npx drizzle-kit generate`). Migrations are applied by
 * scripts/db-migrate.ts through server/db/migrate.ts (same code path as the tests), never by
 * `drizzle-kit push`. Never edit a migration that has already run; add a new one.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./server/db/schema.ts",
  out: "./server/db/migrations",
  strict: true,
  verbose: true,
});
