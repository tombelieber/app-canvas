import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { isMain, root } from "./repo.mts";

export function planWorktree(args: string[], cwd = root) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { dir: { type: "string" }, existing: { type: "boolean" },
      "dry-run": { type: "boolean" }, json: { type: "boolean" }, "no-install": { type: "boolean" } },
  });
  const [branch, baseRef = "HEAD"] = positionals;
  if (!branch || branch.startsWith("-") || baseRef.startsWith("-") || positionals.length > 2 ||
      values.existing && positionals.length === 2) {
    throw Error("Usage: worktree:new -- <branch> [base-ref] [--dir <path>] [--existing] [--dry-run] [--json] [--no-install]");
  }
  const slug = branch.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  if (!slug) throw Error("Branch name must contain a path-safe character.");
  const targetDir = values.dir ? resolve(cwd, values.dir) : join(dirname(resolve(cwd)), `${basename(resolve(cwd))}-${slug}`);
  const gitArgs = values.existing
    ? ["worktree", "add", targetDir, branch]
    : ["worktree", "add", "-b", branch, targetDir, baseRef];
  const npmArgs = values["no-install"] ? null : ["ci", "--prefer-offline", "--no-audit", "--no-fund"];
  return { branch, baseRef, targetDir, gitArgs, npmArgs, dryRun: !!values["dry-run"], json: !!values.json };
}

if (isMain(import.meta.url)) {
  const plan = planWorktree(process.argv.slice(2));
  if (existsSync(plan.targetDir)) throw Error(`Worktree path already exists: ${plan.targetDir}`);
  if (!plan.dryRun) {
    const stdio = plan.json ? ["ignore", "pipe", "inherit"] as const : "inherit";
    execFileSync("git", ["check-ref-format", "--branch", plan.branch], { cwd: root, stdio });
    execFileSync("git", plan.gitArgs, { cwd: root, stdio });
    try {
      if (plan.npmArgs) execFileSync("npm", plan.npmArgs, { cwd: plan.targetDir, stdio });
      else if (existsSync(join(plan.targetDir, "tools/setup-hooks.mts"))) {
        execFileSync(process.execPath, ["tools/setup-hooks.mts"], { cwd: plan.targetDir, stdio });
      }
    } catch (error) {
      throw Error(`Worktree created at ${plan.targetDir}. Finish setup there with npm ci --prefer-offline.`, { cause: error });
    }
  }
  if (plan.json) console.log(JSON.stringify(plan, null, 2));
  else console.log(`${plan.dryRun ? "Planned" : "Created"} worktree for ${plan.branch} at ${plan.targetDir}`);
}
