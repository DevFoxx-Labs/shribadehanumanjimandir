/**
 * Lets plain `node` run this repo's framework-free TypeScript (`server/`, `lib/*.ts`, `scripts/*.ts`)
 * for tests and ops scripts, on any supported Node (20.19+). It transpiles with the project's own
 * `typescript` (no type check: `npm run typecheck` does that). Node's built-in type stripping is not
 * enough here: `server/` uses parameter properties (`constructor(public readonly x …)`), which
 * strip-only mode refuses.
 */
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ts = createRequire(import.meta.url)("typescript");

export async function load(url, context, next) {
  if (!url.startsWith("file:") || !url.endsWith(".ts")) return next(url, context);
  const source = await readFile(fileURLToPath(url), "utf8");
  const out = ts.transpileModule(source, {
    fileName: fileURLToPath(url),
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false, sourceMap: false },
  });
  return { format: "module", source: out.outputText, shortCircuit: true };
}
