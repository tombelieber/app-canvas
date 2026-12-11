import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const cli = new URL("../tools/harness/bin/tom-harness.mts", import.meta.url);
const repo = new URL("../", import.meta.url);
const harness = (...args) => spawnSync(process.execPath, [fileURLToPath(cli), ...args], { cwd: repo, encoding: "utf8" });

test("custom checks catch invalid JSX and cross-layer imports", async () => {
  const { checkSyntax, checkBoundaries } = await import("../tools/custom-lint.mts");
  const sources = new Map([
    ["ui/Alias.js", "import '@tombelieber/agent-canvas';"],
    ["ui/Broken.jsx", "export const view = <main>"],
    ["ui/a.js", "export { b } from './b.js';"],
    ["ui/b.js", "import('node:fs'); import('./a.js'); export const b = 1;"],
    ["lib/a.mjs", "import '../ui/a.js';"],
    ["lib/b.mjs", "import '../ui/overview-document.js';"],
    ["ui/overview-document.js", "export const template = '';"],
    ["services/cloud/worker.mjs", "import('../../lib/a.mjs');"],
  ]);
  assert.deepEqual(checkSyntax(sources).map(({ file }) => file), ["ui/Broken.jsx"]);
  const violations = checkBoundaries(sources, new Map([["@tombelieber/agent-canvas", "lib/server.mjs"]]));
  for (const [file, target] of [
    ["ui/b.js", "node:fs"], ["lib/a.mjs", "ui/a.js"],
    ["services/cloud/worker.mjs", "lib/a.mjs"], ["ui/Alias.js", "lib/server.mjs"],
  ]) assert.ok(violations.some(finding => finding.file === file && finding.message.includes(target)), file);
  assert.ok(violations.every(({ file }) => file !== "lib/b.mjs"));
});

test("shared architecture lint detects dynamic cycles and oversized modules", () => {
  const root = mkdtempSync(join(tmpdir(), "app-canvas-arch-"));
  try {
    writeFileSync(join(root, "package.json"), "{}");
    writeFileSync(join(root, "a.mjs"), "export * from './b.mjs';");
    writeFileSync(join(root, "b.mjs"), "import('./a.mjs');");
    writeFileSync(join(root, "large.mjs"), "// line\n".repeat(601));
    const result = harness("lint", root, "--json");
    assert.equal(result.status, 1, result.stderr);
    const { violations } = JSON.parse(result.stdout);
    assert.ok(violations.some(({ rule, message }) => rule === "cycles" && /a\.mjs.*b\.mjs/.test(message)));
    assert.ok(violations.some(({ rule, file }) => rule === "size-ratchet" && file === "large.mjs"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("affected verification selects owning checks and opt-in browser shards", async () => {
  const { computeAffected } = await import("../tools/harness/src/affected.mts");
  const { loadHarnessConfig } = await import("../tools/harness/src/config.mts");
  const root = mkdtempSync(join(tmpdir(), "app-canvas-affected-"));
  try {
    const init = spawnSync("git", ["init", "--quiet"], { cwd: root, encoding: "utf8" });
    assert.equal(init.status, 0, init.stderr);
    const config = loadHarnessConfig(fileURLToPath(repo));
    for (const file of [
      "ui/OverviewPlane.jsx", "lib/import/store.mjs", "lib/viewports.mjs", "ui/FlowEdge.jsx",
      "ui/canvas.css", "launch/content.mjs", "services/cloud/worker.mjs", "skills/agent-canvas/SKILL.md", "tools/new.mts",
    ]) {
      const path = join(root, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, "");
    }
    const plan = computeAffected(root, config);
    assert.equal(plan.fullRecommended, false);
    assert.ok(plan.checks.includes("lint"));
    for (const owner of ["overview-loader", "import-*", "globals", "viewports", "flow-triggers", "coverage", "i18n", "launch", "cloud", "telemetry*", "cli", "install", "harness"]) {
      assert.ok(plan.checks.some(check => check.includes(owner)), owner);
    }
    for (const shard of ["core-viewer", "import", "dx", "overview", "review-ref", "i18n-launch", "cloud", "onboarding"]) {
      assert.ok(plan.shards.includes(shard), shard);
    }
    writeFileSync(join(root, "lib/new-module.mjs"), "");
    const broad = computeAffected(root, config);
    assert.equal(broad.fullRecommended, true);
    assert.ok(broad.checks.includes("test"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }

  const result = spawnSync("npm", ["run", "--silent", "verify:affected", "--", "--all", "--plan", "--json"], { cwd: repo, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(JSON.parse(result.stdout).shards.includes("onboarding"));
});

test("worktree dry-run preserves branch names and resolves explicit destinations", () => {
  const result = harness("worktree", "feat/capture", "origin/main", "--dry-run", "--json");
  assert.equal(result.status, 0, result.stderr);
  const plan = JSON.parse(result.stdout);
  const checkout = fileURLToPath(repo);
  assert.equal(plan.targetDir, join(checkout, "..", basename(checkout) + "-feat-capture"));
  assert.deepEqual(plan.gitArgs, ["worktree", "add", "-b", "feat/capture", "--", plan.targetDir, "origin/main"]);
  assert.deepEqual(plan.installCommand, ["npm", "ci", "--prefer-offline", "--no-audit", "--no-fund"]);
  const existing = harness("worktree", "feat/capture", "--existing", "--dir", "../review space", "--no-install", "--dry-run", "--json");
  assert.equal(existing.status, 0, existing.stderr);
  assert.deepEqual(JSON.parse(existing.stdout).gitArgs, ["worktree", "add", "--", fileURLToPath(new URL("../review%20space", repo)), "feat/capture"]);
  assert.equal(JSON.parse(existing.stdout).installCommand, null);
});

test("browser shard selection retains the release viewer, import, and onboarding gates", () => {
  const list = (...args) => harness("shards", "--list", "--json", ...args);
  const selected = list("--shard", "dx,review-ref,import", "--concurrency", "3");
  assert.equal(selected.status, 0, selected.stderr);
  const plan = JSON.parse(selected.stdout);
  assert.equal(plan.concurrency, 3);
  assert.deepEqual(plan.shards.map(shard => shard.name), ["dx", "review-ref", "import"]);
  assert.match(plan.shards[1].commands.join(" "), /test:reference/);
  assert.match(plan.shards[2].commands.join(" "), /test:import/);
  const result = list();
  assert.equal(result.status, 0, result.stderr);
  const release = JSON.parse(result.stdout);
  assert.equal(release.concurrency, 4);
  const commands = release.shards.flatMap(shard => shard.commands).join(" ");
  for (const suite of ["test:onboarding", "test:tablet", "test:demo-locales", "test:overview-budget", "test:waitlist"]) {
    assert.ok(commands.includes(suite), suite);
  }
  assert.match(list("--shard", "unknown").stderr, /unknown/i);
  assert.match(list("--concurrency", "0").stderr, /concurrency/i);
});

test("shipping dry-run prints an executable plan without publishing", () => {
  const script = new URL("../scripts/local-ship.mts", import.meta.url);
  const result = spawnSync(process.execPath, [fileURLToPath(script), "all", "--dry-run"], { cwd: repo, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  for (const step of [/check:fast/, /test:shards/, /plugin validate/, /SHA-256/, /gh release create/, /wrangler pages deploy/, /build\.json/]) {
    assert.match(result.stdout, step);
  }
});
