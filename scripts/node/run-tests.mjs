/**
 * `npm test`: runs every tests/*.test.mjs with the TypeScript loader, the same on Windows, Linux
 * and every Node from 20.19 (no shell globbing, no reliance on `node --test` glob support).
 * Extra arguments are passed to `node --test` (e.g. `npm test -- --test-name-pattern=10BE`).
 */
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const files = readdirSync(path.join(root, "tests"))
  .filter((f) => f.endsWith(".test.mjs"))
  .sort()
  .map((f) => path.join("tests", f));
const result = spawnSync(process.execPath, ["--import", "./scripts/node/register.mjs", "--test", ...process.argv.slice(2), ...files], { cwd: root, stdio: "inherit" });
process.exit(result.status ?? 1);
