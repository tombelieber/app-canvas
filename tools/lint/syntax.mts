import { extname } from "node:path";
import { transformSync, type Loader } from "esbuild";

const loaders = new Map<string, Loader>([
  [".js", "js"], [".mjs", "js"], [".jsx", "jsx"], [".mts", "ts"], [".ts", "ts"],
]);

export function checkSyntax(sources: ReadonlyMap<string, string>): string[] {
  const violations: string[] = [];
  for (const [file, source] of sources) {
    const loader = loaders.get(extname(file));
    if (!loader) continue;
    try {
      transformSync(source, { loader, sourcefile: file, logLevel: "silent" });
    } catch (error) {
      violations.push(`${file}: ${(error as Error).message}`);
    }
  }
  return violations;
}
