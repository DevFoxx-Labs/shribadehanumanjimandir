/**
 * Database connection (Plan C1). `DATABASE_URL` picks the engine:
 * - `postgres://…` / `postgresql://…`: production and staging (India region; see docs/runbooks).
 * - `pglite:memory` or `pglite:<dir>`: in-process Postgres (WASM) for local development and tests
 *   only. It is a dev dependency, single-process, and refused in production unless
 *   `DB_LOCAL_VERIFY=true` (a local production build on this machine).
 * Framework-free so tests can use it (relative .ts imports only).
 */
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema.ts";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export type DbKind = "postgres" | "pglite";
export type DbHandle = { db: Db; kind: DbKind; close: () => Promise<void> };

export function parseDatabaseUrl(url: string | undefined): { kind: DbKind; target: string } | null {
  const value = url?.trim();
  if (!value) return null;
  if (value.startsWith("pglite:")) return { kind: "pglite", target: value.slice("pglite:".length) || "memory" };
  if (/^postgres(ql)?:\/\//.test(value)) return { kind: "postgres", target: value };
  throw new Error("DATABASE_URL must start with postgres://, postgresql:// or pglite:");
}

/** Where to say which environment a DB command hits (database-safety: environment first). */
export function describeDatabase(url: string | undefined): string {
  const parsed = parseDatabaseUrl(url);
  if (!parsed) return "no database (DATABASE_URL unset)";
  if (parsed.kind === "pglite") return `local PGlite (${parsed.target})`;
  const host = new URL(parsed.target).hostname;
  const local = host === "localhost" || host === "127.0.0.1";
  return `${local ? "local" : "REMOTE (treat as production)"} Postgres at ${host}`;
}

export async function openDb(url: string, env: { production: boolean; allowLocal?: boolean }): Promise<DbHandle> {
  const parsed = parseDatabaseUrl(url);
  if (!parsed) throw new Error("DATABASE_URL is not set");
  if (parsed.kind === "pglite") {
    if (env.production && !env.allowLocal) throw new Error("PGlite is for development only; set a postgres:// DATABASE_URL in production");
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    if (parsed.target !== "memory") (await import("node:fs")).mkdirSync(parsed.target, { recursive: true });
    const client = parsed.target === "memory" ? new PGlite() : new PGlite(parsed.target);
    const db = drizzle({ client, schema }) as unknown as Db;
    return { db, kind: "pglite", close: () => client.close() };
  }
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const client = postgres(parsed.target, { max: 5, idle_timeout: 20, connect_timeout: 10, onnotice: () => {} });
  const db = drizzle({ client, schema }) as unknown as Db;
  return { db, kind: "postgres", close: () => client.end({ timeout: 5 }) };
}
