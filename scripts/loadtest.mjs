#!/usr/bin/env node
/**
 * Content load test (Plan H7; owner decision 2026-12-20: our own script, no package).
 * Open-loop: requests start at a fixed rate whether or not earlier ones finished, so a slow
 * server shows up as latency and errors instead of being hidden by a waiting client.
 *
 *   BASE_URL=http://localhost:3417 node scripts/loadtest.mjs --rps 100 --seconds 60
 *
 * Only for local or staging. It refuses any host that is not localhost or listed in
 * LOADTEST_ALLOWED_HOSTS (comma-separated, e.g. staging.example.org): never point it at
 * production or at someone else's site. It sends GETs to public pages only (no sign-in, no
 * checkout, no SMS, nothing that costs money).
 */
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const BASE = (process.env.BASE_URL ?? "http://localhost:3417").replace(/\/+$/, "");
const rps = Math.min(Math.max(Number(args.rps ?? 50), 1), 2000);
const seconds = Math.min(Math.max(Number(args.seconds ?? 30), 1), 600);
const timeoutMs = Math.min(Math.max(Number(args.timeout ?? 10000), 100), 60000);

const host = new URL(BASE).hostname;
const allowed = new Set(["localhost", "127.0.0.1", "::1", "[::1]", ...(process.env.LOADTEST_ALLOWED_HOSTS ?? "").split(",").map((h) => h.trim()).filter(Boolean)]);
if (!allowed.has(host)) {
  console.error(`Refusing to load-test ${host}: only localhost or a host in LOADTEST_ALLOWED_HOSTS (staging).`);
  process.exit(2);
}

/** A festival-morning mix: the home page and timings dominate. Weights sum to 100. */
const mix = [
  ["/", 30],
  ["/darshan", 20],
  ["/en", 8],
  ["/en/darshan", 6],
  ["/utsav", 6],
  ["/path/hanuman-chalisa", 8],
  ["/yatra", 6],
  ["/seva", 6],
  ["/parichay", 5],
  ["/sampark", 5],
];
const extra = (process.env.LOADTEST_PATHS ?? "").split(",").map((p) => p.trim()).filter((p) => p.startsWith("/"));
const pool = [...mix.flatMap(([p, w]) => Array(w).fill(p)), ...extra];

const latencies = [];
const statuses = new Map();
let errors = 0;
let inFlight = 0;
let maxInFlight = 0;

async function one(path) {
  const start = performance.now();
  inFlight++;
  maxInFlight = Math.max(maxInFlight, inFlight);
  try {
    const res = await fetch(`${BASE}${path}`, { redirect: "manual", signal: AbortSignal.timeout(timeoutMs), headers: { "user-agent": "ramdoot-loadtest" } });
    await res.arrayBuffer();
    statuses.set(res.status, (statuses.get(res.status) ?? 0) + 1);
    latencies.push(performance.now() - start);
  } catch {
    errors++;
  } finally {
    inFlight--;
  }
}

const pct = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] : NaN);

console.log(`Load test ${BASE}: ${rps} req/s for ${seconds} s (${rps * seconds} requests), timeout ${timeoutMs} ms`);
const started = performance.now();
const all = [];
const interval = 1000 / rps;
for (let i = 0; i < rps * seconds; i++) {
  const due = started + i * interval;
  const wait = due - performance.now();
  if (wait > 1) await new Promise((r) => setTimeout(r, wait));
  all.push(one(pool[i % pool.length]));
}
await Promise.all(all);
const elapsed = (performance.now() - started) / 1000;

const sorted = latencies.sort((a, b) => a - b);
const ok = [...statuses].filter(([s]) => s >= 200 && s < 400).reduce((n, [, c]) => n + c, 0);
const total = rps * seconds;
const summary = {
  requests: total,
  achievedRps: Number((total / elapsed).toFixed(1)),
  ok,
  errors,
  statuses: Object.fromEntries(statuses),
  p50ms: Math.round(pct(sorted, 50)),
  p95ms: Math.round(pct(sorted, 95)),
  p99ms: Math.round(pct(sorted, 99)),
  maxMs: Math.round(sorted.at(-1) ?? NaN),
  maxInFlight,
};
console.log(JSON.stringify(summary, null, 2));

// Gates (override with --p95 / --error-rate): fail the run, so CI or a person sees it.
const p95Gate = Number(args.p95 ?? 800);
const errorGate = Number(args["error-rate"] ?? 0.01);
const errorRate = (total - ok) / total;
const pass = summary.p95ms <= p95Gate && errorRate <= errorGate;
console.log(pass ? `PASS (p95 ≤ ${p95Gate} ms, errors ≤ ${errorGate * 100}%)` : `FAIL (p95 ${summary.p95ms} ms vs ${p95Gate}; error rate ${(errorRate * 100).toFixed(2)}%)`);
process.exit(pass ? 0 : 1);
