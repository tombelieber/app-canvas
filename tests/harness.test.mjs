import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import test from "node:test";

async function tool(path) {
  assert.ok(existsSync(new URL(path, import.meta.url)), `${path} must exist`);
  return import(path);
}

test("architecture checks catch invalid JSX, dynamic cycles, and cross-layer imports", async () => {
  const { checkSyntax, checkBoundaries, checkSizeRatchet } = await tool("../tools/arch-lint.mts");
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
  assert.match(checkSyntax(sources).join("\n"), /ui\/Broken\.jsx/);
  const violations = checkBoundaries(sources, new Map([["@tombelieber/agent-canvas", "lib/server.mjs"]])).join("\n");
  for (const pattern of [/cycle.*ui\/a\.js.*ui\/b\.js/i, /ui\/b\.js.*node:fs/, /lib\/a\.mjs.*ui\/a\.js/, /services\/cloud\/worker\.mjs.*lib\/a\.mjs/]) {
    assert.match(violations, pattern);
  }
  assert.match(violations, /ui\/Alias\.js.*lib\/server\.mjs/);
  assert.doesNotMatch(violations, /lib\/b\.mjs/);
  assert.match(checkSizeRatchet(new Map([["ui/large.js", "x\n".repeat(601)]]), {}).join("\n"), /ui\/large\.js.*601/);
});

test("affected verification includes each owning suite and keeps browser runs opt-in", async () => {
  const { planVerification } = await tool("../tools/verify-affected.mts");
  const touched = [
    "ui/OverviewPlane.jsx", "lib/import/store.mjs", "lib/viewports.mjs", "ui/FlowEdge.jsx",
    "ui/canvas.css", "launch/content.mjs", "services/cloud/worker.mjs", "skills/agent-canvas/SKILL.md", "tools/new.mts",
  ];
  const plan = planVerification(touched);
  for (const file of [
    "overview-loader", "import-durability", "globals", "viewports", "flow-triggers", "coverage",
    "i18n", "launch", "cloud", "telemetry-dimensions", "cli", "install", "harness",
  ]) assert.ok(plan.unitTests.includes(`tests/${file}.test.mjs`), file);
  for (const gate of ["dom", "import", "dx", "grouping", "navigation", "review", "i18n", "launch", "waitlist", "onboarding"]) {
    assert.ok(plan.browser.includes(`test:${gate}`), gate);
  }
  assert.deepEqual(plan.checks, [["run", "check:fast"], ["run", "check:privacy"], ["run", "check", "--prefix", "services/cloud"]]);
  assert.ok(planVerification(["lib/new-module.mjs"]).unitTests.includes("tests/protocol.test.mjs"));
  assert.deepEqual(planVerification(["AGENTS.md"]).browser, []);
});

test("worktree planning preserves branch names and resolves explicit destinations", async () => {
  const { planWorktree } = await tool("../tools/worktree-new.mts");
  const plan = planWorktree(["feat/capture", "origin/main", "--dry-run", "--json"], "/tmp/app-canvas");
  assert.equal(plan.targetDir, "/tmp/app-canvas-feat-capture");
  assert.deepEqual(plan.gitArgs, ["worktree", "add", "-b", "feat/capture", plan.targetDir, "origin/main"]);
  assert.deepEqual(plan.npmArgs, ["ci", "--prefer-offline", "--no-audit", "--no-fund"]);
  assert.equal(plan.dryRun, true);
  const existing = planWorktree(["feat/capture", "--existing", "--dir", "../review space", "--no-install"], "/tmp/app-canvas");
  assert.deepEqual(existing.gitArgs, ["worktree", "add", "/tmp/review space", "feat/capture"]);
  assert.equal(existing.npmArgs, null);
  assert.throws(() => planWorktree(["feat/capture", "--dir"]));
});

test("browser shard selection retains the release viewer, import, and onboarding gates", async () => {
  const { planShards } = await tool("../tools/run-browser-shards.mts");
  const plan = planShards(["--shard", "dx,review-ref,import", "--concurrency", "3"]);
  assert.equal(plan.concurrency, 3);
  assert.deepEqual(plan.shards.map(shard => shard.name), ["dx", "review-ref", "import"]);
  assert.ok(plan.shards[1].scripts.includes("test:reference"));
  assert.ok(plan.shards[2].scripts.includes("test:import"));
  const release = planShards([]);
  assert.equal(release.concurrency, 4);
  const scripts = release.shards.flatMap(shard => shard.scripts);
  for (const suite of ["test:onboarding", "test:tablet", "test:demo-locales", "test:overview-budget", "test:waitlist"]) {
    assert.ok(scripts.includes(suite), suite);
  }
  assert.throws(() => planShards(["--shard", "unknown"]), /unknown/i);
  assert.throws(() => planShards(["--concurrency", "0"]), /concurrency/i);
});

test("shipping dry-run prints an executable plan without publishing", () => {
  const script = new URL("../scripts/local-ship.mts", import.meta.url);
  const result = spawnSync(process.execPath, [script.pathname, "all", "--dry-run"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  for (const step of [/check:fast/, /test:shards/, /plugin validate/, /SHA-256/, /gh release create/, /wrangler pages deploy/, /build\.json/]) {
    assert.match(result.stdout, step);
  }
});
