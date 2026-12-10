import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadContent } from "../../launch/content.mjs";
import { syncReadmes } from "../../launch/readmes.mjs";

export async function checkReleaseMetadata(root: string): Promise<string[]> {
  const read = (file: string) => readFileSync(join(root, file), "utf8");
  const pkg = JSON.parse(read("package.json"));
  const lock = JSON.parse(read("package-lock.json"));
  const plugin = JSON.parse(read(".claude-plugin/plugin.json"));
  const marketplace = JSON.parse(read(".claude-plugin/marketplace.json"));
  const violations: string[] = [];
  if (pkg.version !== plugin.version || pkg.version !== lock.version || pkg.version !== lock.packages?.[""]?.version) {
    violations.push("Package, lockfile and Claude plugin must declare the same version");
  }
  if (marketplace.name !== plugin.name || marketplace.plugins?.length !== 1 ||
      marketplace.plugins[0].name !== plugin.name || marketplace.plugins[0].source !== "./") {
    violations.push("Standalone marketplace must resolve the local Agent Canvas plugin");
  }
  for (const file of ["README.md", "AGENT_GUIDE.md", "skills/agent-canvas/SKILL.md"]) {
    const pins = [...read(file).matchAll(/github:tombelieber\/app-canvas#v([\w.-]+)/g)];
    if (!pins.length || pins.some(pin => pin[1] !== pkg.version)) {
      violations.push(`${file} must pin the current Agent Canvas release`);
    }
  }
  for (const file of ["locales.mjs", "telemetry-contract.mjs"]) {
    if (read(`lib/${file}`) !== read(`services/cloud/${file}`)) {
      violations.push(`Worker contract differs from lib/${file}. Run npm run sync:cloud-contract.`);
    }
  }
  try {
    await syncReadmes(await loadContent(), true);
  } catch (error) {
    violations.push((error as Error).message);
  }
  return violations;
}
