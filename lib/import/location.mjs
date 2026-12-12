import { lstat, readFile, realpath } from "node:fs/promises";
import { resolve, dirname, basename, join, relative, isAbsolute, sep } from "node:path";
import { homedir, tmpdir } from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
const exec = promisify(execFile);
export const contains = (parent, child) => { const rel = relative(parent, child); return !rel || rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel); };

// Resolve OS aliases even when the final project directory does not exist yet.
export async function canonicalLocation(path) {
  let current = resolve(path), tail = [];
  for (;;) {
    try { return join(await realpath(current), ...tail); }
    catch (error) { if (error.code !== "ENOENT") throw error; tail.unshift(basename(current)); current = dirname(current); }
  }
}
async function git(path, args) {
  try { return (await exec("git", ["-C", path, ...args], { maxBuffer: 65536 })).stdout.trim(); }
  catch (error) { if (error.code === "ENOENT" || error.code === 128) return undefined; throw error; }
}
async function temporaryLocation(target) {
  const temporary = await Promise.all([tmpdir(), "/tmp", "/var/tmp"].map(canonicalLocation));
  return temporary.some(root => contains(root, target)) || /(?:^|\/)(?:\.artifacts|\.cache|node_modules|\.Trash)(?:\/|$)/.test(target);
}
export async function gitRoot(path) {
  let existing = await canonicalLocation(path);
  for (;;) {
    try {
      if ((await lstat(existing)).isDirectory()) break;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    existing = dirname(existing);
  }
  const root = await git(existing, ["rev-parse", "--show-toplevel"]);
  return root ? canonicalLocation(root) : undefined;
}
async function isToolCheckout(root) {
  try {
    const name = JSON.parse(await readFile(join(root, "package.json"), "utf8"))?.name;
    return name === "@tombelieber/agent-canvas" || name === "@tombelieber/app-canvas";
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) return false;
    throw error;
  }
}
export async function detectTargetRepo(startDir = process.cwd()) {
  const root = await gitRoot(startDir);
  if (!root || (await lstat(join(root, ".git"))).isFile() || await temporaryLocation(root) || await isToolCheckout(root)) return undefined;
  return root;
}
export async function resolveTargetRepo(repo, { allowEphemeral = false } = {}) {
  if (!repo) throw Error("--repo must name an existing directory");
  const directory = await canonicalLocation(repo);
  const info = await lstat(directory).catch(error => {
    if (error.code !== "ENOENT") throw error;
  });
  if (!info?.isDirectory()) throw Error(`--repo must name an existing directory: ${directory}`);
  const root = await gitRoot(directory) || directory;
  if (!allowEphemeral && await isToolCheckout(root)) throw Error("--repo points to the Agent Canvas tool checkout. Choose a target repository or explicitly pass --allow-ephemeral.");
  return root;
}
export async function repositoryOutput(repo, out) {
  const target = await canonicalLocation(resolve(repo, out));
  if (!contains(repo, target)) throw Error(`Output path escapes --repo (${repo}): ${out}`);
  return target;
}
export async function locationRisks(path) {
  const target = await canonicalLocation(path), risks = [];
  if (await temporaryLocation(target)) risks.push("temporary or disposable directory");
  const repo = await gitRoot(target);
  if (repo) {
    if ((await lstat(join(repo, ".git"))).isFile()) risks.push("linked Git worktree removed by worktree cleanup");
    try { await exec("git", ["-C", repo, "check-ignore", "--no-index", "--quiet", "--", target]); risks.push("Git-ignored project excluded from snapshots"); }
    catch (error) { if (error.code !== 1) throw error; }
  }
  return { target, risks, repository: repo };
}
export async function storageHome() {
  const configured = process.env.APP_CANVAS_HOME;
  if (configured && !isAbsolute(configured)) throw Error("APP_CANVAS_HOME must be an absolute durable directory");
  const result = await locationRisks(configured || join(homedir(), ".local", "share", "app-canvas"));
  if (result.repository || /(?:^|\/)(?:\.artifacts|\.cache|node_modules|\.Trash)(?:\/|$)/.test(result.target)) throw Error("APP_CANVAS_HOME must be outside Git checkouts and disposable directories");
  return result.target;
}
export async function projectLocation(directory, { title = "project", allowEphemeral = false, cwd = process.cwd(), repo, preferRepo = false } = {}) {
  const home = await storageHome();
  const slug = title.replace(/[^a-z0-9.-]+/gi, "-").slice(0, 80) || "project";
  const defaultImport = () => join("ui-review", "imports", `${slug}-${randomUUID().slice(0, 8)}`);
  if (repo !== undefined) {
    const targetRepo = await resolveTargetRepo(repo && resolve(cwd, repo), { allowEphemeral });
    directory = await repositoryOutput(targetRepo, directory || defaultImport());
  } else if (!directory && preferRepo) {
    const detected = await detectTargetRepo(cwd);
    if (detected) {
      const { target, risks } = await locationRisks(join(detected, defaultImport()));
      if (!risks.length && contains(detected, target)) directory = target;
    }
  }
  if (!directory) return join(home, "projects", `${slug}-${randomUUID()}`);
  const { target, risks } = await locationRisks(resolve(cwd, directory));
  if (contains(target, home) || contains(home, target) && !contains(join(home, "projects"), target)) throw Error("Project must be separate from recovery storage; use its projects directory or another location");
  if (risks.length && !contains(join(home, "projects"), target) && !allowEphemeral) throw Error(`Unsafe project location: ${risks.join("; ")}. Omit --out for durable storage, choose a durable repository-owned path, or explicitly acknowledge --allow-ephemeral (API: allowEphemeral: true). Recovery checkpoints still use APP_CANVAS_HOME.`);
  return target;
}
