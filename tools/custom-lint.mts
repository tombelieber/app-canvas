import { copyFileSync, readFileSync } from "node:fs";
import { isBuiltin } from "node:module";
import { extname, join, posix } from "node:path";
import { transformSync, type Loader } from "esbuild";
import ts from "typescript";
import { loadContent } from "../launch/content.mjs";
import { syncReadmes } from "../launch/readmes.mjs";
import type { HarnessViolation, LintContext } from "./harness/src/lint/types.mts";
import { isMain, root as repoRoot } from "./repo.mts";

const cloudContract = ["locales.mjs", "telemetry-contract.mjs"];

const loaders = new Map<string, Loader>([
  [".js", "js"], [".mjs", "js"], [".jsx", "jsx"], [".mts", "ts"], [".ts", "ts"],
]);

export function checkSyntax(sources: ReadonlyMap<string, string>): HarnessViolation[] {
  const violations: HarnessViolation[] = [];
  for (const [file, source] of sources) {
    const loader = loaders.get(extname(file));
    if (!loader) continue;
    try {
      transformSync(source, { loader, sourcefile: file, logLevel: "silent" });
    } catch (error) {
      violations.push({
        rule: "syntax", file, message: (error as Error).message, fix: "Correct the source syntax.",
      });
    }
  }
  return violations;
}

const serverOnly = new Set([
  "lib/server.mjs", "lib/measure.mjs", "lib/static.mjs", "lib/install.mjs",
  "lib/import/server.mjs", "lib/import/store.mjs", "lib/import/session.mjs", "lib/import/cli.mjs",
]);
const pureTemplates = new Set(["ui/overview-document.js", "ui/import/editor-runtime.js"]);

function imports(file: string, text: string): Set<string> {
  const specifiers = new Set<string>();
  const kind = file.endsWith(".jsx") ? ts.ScriptKind.JSX : undefined;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, kind);
  function visit(node: ts.Node) {
    let specifier: ts.Node | undefined;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      specifier = node.moduleSpecifier;
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      specifier = node.moduleReference.expression;
    } else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      ts.isIdentifier(node.expression) && node.expression.text === "require")) {
      specifier = node.arguments[0];
    }
    if (specifier && ts.isStringLiteralLike(specifier)) specifiers.add(specifier.text);
    ts.forEachChild(node, visit);
  }
  visit(source);
  return specifiers;
}

function resolveLocal(file: string, specifier: string, sources: ReadonlyMap<string, string>) {
  const target = posix.normalize(posix.join(posix.dirname(file), specifier.split(/[?#]/, 1)[0]));
  if (sources.has(target) || posix.extname(target)) return target;
  return [".js", ".mjs", ".jsx", ".mts", ".ts"]
    .flatMap(ext => [target + ext, `${target}/index${ext}`]).find(path => sources.has(path)) ?? target;
}

export function checkBoundaries(
  sources: ReadonlyMap<string, string>,
  aliases: ReadonlyMap<string, string> = new Map(),
): HarnessViolation[] {
  const violations: HarnessViolation[] = [];
  const reject = (file: string, message: string) => violations.push({
    rule: "canvas-boundaries", file, message, fix: "Keep the dependency within its supported layer.",
  });
  const graph = new Map<string, string[]>();
  const forbiddenInUi = new Map<string, string>();
  for (const [file, source] of sources) {
    const edges: string[] = [];
    graph.set(file, edges);
    for (const specifier of imports(file, source)) {
      if (isBuiltin(specifier) || specifier.startsWith("node:")) forbiddenInUi.set(file, specifier);
      const target = aliases.get(specifier) ??
        (specifier.startsWith(".") ? resolveLocal(file, specifier, sources) : undefined);
      if (!target) continue;
      if (serverOnly.has(target)) forbiddenInUi.set(file, target);
      if (file.startsWith("lib/") && target.startsWith("ui/") && !pureTemplates.has(target)) {
        reject(file, `Imports non-template UI module ${target}`);
      }
      if (file.startsWith("services/cloud/") && /^(lib|ui)\//.test(target)) {
        reject(file, `Imports ${target} outside the cloud service boundary`);
      }
      if (sources.has(target)) edges.push(target);
    }
  }

  for (const file of graph.keys()) {
    if (!file.startsWith("ui/")) continue;
    const reachable = new Set<string>();
    const pending = [file];
    for (const current of pending) {
      if (reachable.has(current)) continue;
      reachable.add(current);
      const forbidden = forbiddenInUi.get(current);
      if (forbidden) reject(file, `Reaches server-only module ${forbidden} through ${current}`);
      pending.push(...graph.get(current) ?? []);
    }
  }
  return violations;
}

export async function checkReleaseMetadata(root: string): Promise<HarnessViolation[]> {
  const read = (file: string) => readFileSync(join(root, file), "utf8");
  const pkg = JSON.parse(read("package.json"));
  const lock = JSON.parse(read("package-lock.json"));
  const plugin = JSON.parse(read(".claude-plugin/plugin.json"));
  const marketplace = JSON.parse(read(".claude-plugin/marketplace.json"));
  const violations: HarnessViolation[] = [];
  const reject = (file: string, message: string, fix: string) =>
    violations.push({ rule: "release-metadata", file, message, fix });
  if (pkg.version !== plugin.version || pkg.version !== lock.version || pkg.version !== lock.packages?.[""]?.version) {
    reject("package.json", "Package, lockfile and Claude plugin must declare the same version.",
      "Align package.json, package-lock.json and .claude-plugin/plugin.json.");
  }
  if (marketplace.name !== plugin.name || marketplace.plugins?.length !== 1 ||
      marketplace.plugins[0].name !== plugin.name || marketplace.plugins[0].source !== "./") {
    reject(".claude-plugin/marketplace.json", "Standalone marketplace must resolve the local Agent Canvas plugin.",
      "Point the matching marketplace entry at ./");
  }
  for (const file of ["README.md", "AGENT_GUIDE.md", "skills/agent-canvas/SKILL.md"]) {
    const pins = [...read(file).matchAll(/github:tombelieber\/app-canvas#v([\w.-]+)/g)];
    if (!pins.length || pins.some(pin => pin[1] !== pkg.version)) {
      reject(file, "Release pin differs from the current Agent Canvas version.", `Use the v${pkg.version} release pin.`);
    }
  }
  for (const file of cloudContract) {
    if (read(`lib/${file}`) !== read(`services/cloud/${file}`)) {
      reject(`services/cloud/${file}`, `Worker contract differs from lib/${file}.`, "Run npm run sync:cloud-contract.");
    }
  }
  try {
    await syncReadmes(await loadContent(), true);
  } catch (error) {
    reject("README.md", (error as Error).message, "Run npm run docs:generate.");
  }
  return violations;
}

export async function runCustomLint({ root, codeFiles }: LintContext): Promise<HarnessViolation[]> {
  const sources = new Map(codeFiles.map(file => [file, readFileSync(join(root, file), "utf8")]));
  const { name, exports } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const aliases = new Map(Object.entries(exports as Record<string, string>)
    .map(([key, file]) => [name + (key === "." ? "" : key.slice(1)), file.slice(2)] as const));
  return [...checkSyntax(sources), ...checkBoundaries(sources, aliases), ...await checkReleaseMetadata(root)];
}

if (isMain(import.meta.url)) {
  if (process.argv[2] !== "--sync-cloud-contract" || process.argv.length !== 3) {
    throw Error("Usage: npm run sync:cloud-contract");
  }
  for (const file of cloudContract) {
    copyFileSync(join(repoRoot, "lib", file), join(repoRoot, "services/cloud", file));
  }
}
