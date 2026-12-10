import { isBuiltin } from "node:module";
import { posix } from "node:path";
import ts from "typescript";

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
): string[] {
  const violations: string[] = [];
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
        violations.push(`${file} imports non-template UI module ${target}`);
      }
      if (file.startsWith("services/cloud/") && /^(lib|ui)\//.test(target)) {
        violations.push(`${file} imports ${target} outside the cloud service boundary`);
      }
      if (sources.has(target)) edges.push(target);
    }
  }

  const visited = new Set<string>();
  const active = new Set<string>();
  const path: string[] = [];
  function findCycles(file: string) {
    if (active.has(file)) {
      violations.push(`Module cycle: ${[...path.slice(path.indexOf(file)), file].join(" -> ")}`);
      return;
    }
    if (visited.has(file)) return;
    visited.add(file);
    active.add(file);
    path.push(file);
    for (const dep of graph.get(file) ?? []) findCycles(dep);
    path.pop();
    active.delete(file);
  }
  for (const file of graph.keys()) findCycles(file);

  for (const file of graph.keys()) {
    if (!file.startsWith("ui/")) continue;
    const reachable = new Set<string>();
    const pending = [file];
    for (const current of pending) {
      if (reachable.has(current)) continue;
      reachable.add(current);
      const forbidden = forbiddenInUi.get(current);
      if (forbidden) violations.push(`${file} reaches server-only module ${forbidden} through ${current}`);
      pending.push(...graph.get(current) ?? []);
    }
  }
  return violations;
}
