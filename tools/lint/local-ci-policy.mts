import { accessSync, constants, existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function checkLocalCiPolicy(root: string): string[] {
  const violations: string[] = [];
  for (const [hook, command] of [["pre-commit", "npm run check:fast"], ["pre-push", "npm run check"]]) {
    const file = join(root, ".githooks", hook);
    try {
      accessSync(file, constants.X_OK);
      if (!readFileSync(file, "utf8").split(/\r?\n/).some(line => line.trim() === command)) {
        violations.push(`.githooks/${hook} must run ${command}`);
      }
    } catch {
      violations.push(`.githooks/${hook} must exist and be executable`);
    }
  }
  const workflows = join(root, ".github/workflows");
  if (existsSync(workflows)) {
    for (const file of readdirSync(workflows)) {
      if (/\.ya?ml$/i.test(file)) violations.push(`Cloud workflow is outside the local CI policy: .github/workflows/${file}`);
    }
  }
  return violations;
}
