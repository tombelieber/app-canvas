import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { checkSyntax } from "./lint/syntax.mts";
import { checkBoundaries } from "./lint/boundaries.mts";
import { checkReleaseMetadata } from "./lint/release-metadata.mts";
import { checkSizeRatchet } from "./lint/size-ratchet.mts";
import { checkLocalCiPolicy } from "./lint/local-ci-policy.mts";
import { checkDocFreshness } from "./lint/doc-freshness.mts";
import { isMain, root } from "./repo.mts";

export { checkSyntax, checkBoundaries, checkSizeRatchet };

const folders = ["bin", "lib", "ui", "scripts", "launch", "services", "tools", "tests"];
const extensions = new Set([".js", ".mjs", ".jsx", ".mts", ".ts"]);
const excluded = new Set([".artifacts", ".wrangler", "examples", "node_modules"]);

function readSources(): Map<string, string> {
  const sources = new Map<string, string>();
  function visit(folder: string) {
    for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
      const path = `${folder}/${entry.name}`;
      if (entry.isDirectory() && !excluded.has(entry.name)) visit(path);
      if (entry.isFile() && extensions.has(extname(entry.name))) {
        sources.set(path, readFileSync(join(root, path), "utf8"));
      }
    }
  }
  for (const folder of folders) {
    if (existsSync(join(root, folder))) visit(folder);
  }
  return sources;
}

export async function runArchitectureCheck() {
  const sources = readSources();
  const read = (path: string) => readFileSync(join(root, path), "utf8");
  const pkg = JSON.parse(read("package.json"));
  const aliases = new Map(Object.entries(pkg.exports as Record<string, string>)
    .map(([key, file]) => [pkg.name + (key === "." ? "" : key.slice(1)), file.slice(2)] as const));
  const violations = [
    ...checkSyntax(sources),
    ...checkBoundaries(sources, aliases),
    ...checkSizeRatchet(sources, JSON.parse(read("tools/size-ratchet.json"))),
    ...checkLocalCiPolicy(root),
    ...checkDocFreshness(read("AGENTS.md"), pkg.scripts),
    ...await checkReleaseMetadata(root),
  ];
  if (violations.length) throw Error(violations.join("\n"));
  console.log(`Architecture and release metadata passed (${sources.size} source files).`);
}

if (isMain(import.meta.url)) await runArchitectureCheck();
