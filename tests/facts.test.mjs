// Run: pnpm test. Guards PRD v2 §12 "no conflicting facts" (Plan A4): temple facts live only in
// content/facts.ts (contact, distances, office hours) and lib/timings.ts config (darshan/aarti).
// Any page or component that types one in directly fails here, so two pages can never disagree.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const roots = ["app", "components", "lib", "messages"];
/** Files allowed to hold such values: the sources of truth, formatters, and the dev gallery's demo props. */
const allowed = new Set([
  "lib/timings.ts",
  "lib/format.ts",
  "components/ramdoot/component-gallery.tsx",
  "components/ramdoot/demos.tsx",
]);

const patterns = [
  { what: "clock time (6:30 PM)", re: /\b\d{1,2}:\d{2}\s?(?:AM|PM|am|pm)\b/ },
  { what: "time literal (\"18:30\")", re: /["'`][0-2]?\d:[0-5]\d["'`]/ },
  { what: "distance (7 km / 7 किमी)", re: /\b\d+(?:\.\d+)?\s?(?:km|किमी|कि\.मी\.)/ },
  { what: "Indian phone number", re: /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/ },
];

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (/\.(ts|tsx)$/.test(name)) yield path.replaceAll("\\", "/");
  }
}

test("no page or component hard-codes a temple fact", () => {
  const hits = [];
  for (const root of roots) {
    for (const file of files(root)) {
      if (allowed.has(file)) continue;
      readFileSync(file, "utf8").split("\n").forEach((line, i) => {
        for (const { what, re } of patterns) if (re.test(line)) hits.push(`${file}:${i + 1} ${what}: ${line.trim()}`);
      });
    }
  }
  assert.deepEqual(hits, [], `Move these into content/facts.ts or the timings config:\n${hits.join("\n")}`);
});

test("the registry keeps every distance unconfirmed or positive, with unique ids", () => {
  const src = readFileSync("content/facts.ts", "utf8");
  const ids = [...src.matchAll(/\{ id: "([^"]+)", from:/g)].map((m) => m[1]);
  assert.ok(ids.length > 0);
  assert.equal(new Set(ids).size, ids.length, "duplicate distance id");
  for (const m of src.matchAll(/\bkm: ([^,\n]+),/g)) {
    assert.ok(m[1] === "null" || Number(m[1]) > 0, `bad km value ${m[1]}`);
  }
});
