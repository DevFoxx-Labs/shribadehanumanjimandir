/**
 * Checkout benchmark (Plan H7): N checkouts per minute against the real checkout service and
 * capacity pools, in-process (no gateway, no SMS: the gateway order is never created). It
 * reports throughput and latency and asserts that a limited slot is never oversold.
 *
 *   node --import <ts loader> scripts/bench-checkout.ts --per-minute 200 --minutes 1
 *
 * Database: in-memory PGlite by default. DATABASE_URL is used only when it points at a local
 * host (localhost / 127.0.0.1) or a host in BENCH_ALLOWED_HOSTS (staging): it writes test
 * devotees and checkouts, so it must never run against production. PGlite is single-threaded;
 * the number that matters for launch comes from a run on staging Postgres (docs/owner-todo.md).
 */
import { randomBytes } from "node:crypto";
import { makeCatalog, type CatalogEntry } from "../server/commerce/catalog.ts";
import { ensurePool } from "../server/commerce/capacity.ts";
import { SoldOutError, startCheckout } from "../server/commerce/checkout.ts";
import { openDb } from "../server/db/client.ts";
import { runMigrations } from "../server/db/migrate.ts";
import { capacityPools, devotees } from "../server/db/schema.ts";
import { eq } from "drizzle-orm";

const arg = (name: string, fallback: number) => {
  const i = process.argv.indexOf(`--${name}`);
  const v = i >= 0 ? Number(process.argv[i + 1]) : fallback;
  return Number.isFinite(v) && v > 0 ? v : fallback;
};
const perMinute = Math.min(arg("per-minute", 200), 5000);
const minutes = Math.min(arg("minutes", 1), 10);
// At most 100 000 rows per run (5-digit counter below).
const capacity = Math.min(arg("capacity", 50), 100000);

function target(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || url.startsWith("pglite:")) return "pglite:memory";
  const host = new URL(url).hostname;
  const allowed = new Set(["localhost", "127.0.0.1", ...(process.env.BENCH_ALLOWED_HOSTS ?? "").split(",").map((h) => h.trim()).filter(Boolean)]);
  if (!allowed.has(host)) {
    console.error(`Refusing to benchmark against ${host}: only local or a host in BENCH_ALLOWED_HOSTS (staging).`);
    process.exit(2);
  }
  return url;
}

const POOL = `bench:${randomBytes(4).toString("hex")}`;
const catalog = makeCatalog([
  {
    kind: "seva",
    async price(_db, line) {
      return { kind: "seva", ref: line.ref, titleHi: "परीक्षण", titleEn: "Bench", unitPaise: 1100_00, qty: line.qty, poolKey: line.ref === "limited" ? POOL : null, needsAddress: false, details: null };
    },
  } as CatalogEntry,
]);

const url = target();
console.log(`Environment: ${url === "pglite:memory" ? "in-memory PGlite (local, throwaway)" : `local/staging Postgres (${new URL(url).hostname})`}`);
const handle = await openDb(url, { production: false });
const { db } = handle;
if (url === "pglite:memory") await runMigrations(handle);
await ensurePool(db, POOL, capacity);

const total = perMinute * minutes;
// Placeholder numbers (never messaged: the bench sends no SMS, email or WhatsApp). A per-run
// prefix keeps repeated staging runs from colliding with earlier rows.
const runTag = String(Math.floor(Math.random() * 90) + 10);
const people: string[] = [];
for (let i = 0; i < total; i += 500) {
  const batch = Array.from({ length: Math.min(500, total - i) }, (_, j) => ({ phone: `+91900${runTag}${String(i + j).padStart(5, "0")}`, phoneVerifiedAt: new Date() }));
  const rows = await db.insert(devotees).values(batch).onConflictDoNothing().returning({ id: devotees.id });
  people.push(...rows.map((r) => r.id));
}

const latencies: number[] = [];
let ok = 0;
let soldOut = 0;
let failed = 0;
const interval = 60_000 / perMinute;
const started = performance.now();
const work: Promise<void>[] = [];
for (let i = 0; i < people.length; i++) {
  const wait = started + i * interval - performance.now();
  if (wait > 1) await new Promise((r) => setTimeout(r, wait));
  // Half compete for the limited slot (the race that matters), half buy an open item.
  const ref = i % 2 === 0 ? "limited" : "open";
  work.push(
    (async () => {
      const t = performance.now();
      try {
        await startCheckout(db, catalog, people[i], { lines: [{ kind: "seva", ref, qty: 1 }], idempotencyKey: randomBytes(12).toString("base64url") }, { ipMasked: "127.0.0.0", userAgent: "bench", now: new Date(), noticeVersion: "bench" });
        ok++;
      } catch (e) {
        if (e instanceof SoldOutError) soldOut++;
        else failed++;
      } finally {
        latencies.push(performance.now() - t);
      }
    })(),
  );
}
await Promise.all(work);
const elapsed = (performance.now() - started) / 1000;
const [pool] = await db.select().from(capacityPools).where(eq(capacityPools.key, POOL));
latencies.sort((a, b) => a - b);
const pct = (p: number) => Math.round(latencies[Math.min(latencies.length - 1, Math.ceil((p / 100) * latencies.length) - 1)] ?? NaN);
const result = { attempted: people.length, perMinuteAchieved: Math.round((people.length / elapsed) * 60), ok, soldOut, failed, p50ms: pct(50), p95ms: pct(95), p99ms: pct(99), pool: { capacity: pool.capacity, held: pool.held, booked: pool.booked } };
console.log(JSON.stringify(result, null, 2));
await handle.close();

const oversold = pool.held + pool.booked > pool.capacity;
const pass = !oversold && failed === 0;
console.log(pass ? "PASS (no oversell, no unexpected errors)" : `FAIL (${oversold ? "OVERSOLD" : ""} ${failed} errors)`);
process.exit(pass ? 0 : 1);
