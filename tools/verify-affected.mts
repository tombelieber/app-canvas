import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { runCommand } from "./run-command.mts";
import { runSuites } from "./run-browser-shards.mts";
import { isMain, root } from "./repo.mts";

const routes = [
  [/^ui\/(?:OverviewPlane\.jsx|overview-[^/]+|ScreenNode\.jsx|layout\.js)$/, /^(overview-loader)\.test\.mjs$/, ["dom", "import", "dx", "grouping"]],
  [/^(ui|lib)\/import\//, /^import-.*\.test\.mjs$/, ["import"]],
  [/^(?:lib\/(?:globals\.mjs|preview-globals\.js|viewports\.mjs)|ui\/(?:GlobalControls|ViewportFilter)\.jsx)$/, /^(globals|viewports)\.test\.mjs$/, ["dx"]],
  [/^(?:lib\/coverage\.mjs|ui\/(?:FlowEdge\.jsx|camera-storage\.js))$/, /^(flow-triggers|coverage)\.test\.mjs$/, ["dx", "navigation"]],
  [/^ui\/(?:canvas\.(?:jsx|css)|WorkbenchChrome\.jsx|use[^/]*\.js)$/, null, ["dx", "dom", "navigation", "review"]],
  [/^(?:ui\/locales\/|launch\/|lib\/locales\.mjs$|scripts\/build-launch\.mjs$)/, /^(i18n|launch(?:-localization)?)\.test\.mjs$/, ["i18n", "launch"]],
  [/^services\/cloud\//, /^(cloud|waitlist|telemetry[^.]*)\.test\.mjs$/, ["waitlist"]],
  [/^(?:bin\/|skills\/|\.claude-plugin\/|(?:README[^/]*|AGENT_GUIDE|CHANGELOG)\.md$|scripts\/(?:package-release|privacy-check)\.mjs$)/, /^(cli|install)\.test\.mjs$/, ["onboarding"]],
  [/^(?:tools\/|\.githooks\/|\.github\/workflows\/|scripts\/(?:check\.mjs|local-ship\.mts)$|(?:biome\.json|package(?:-lock)?\.json|\.nvmrc|\.npmrc|AGENTS\.md)$)/, /^harness\.test\.mjs$/, []],
  [/^lib\/telemetry(?:-contract|-http)?\.mjs$/, /^(cloud|.*telemetry[^.]*)\.test\.mjs$/, ["telemetry", "waitlist"]],
] as const;

function gitPaths(args: string[]): string[] {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
}

export function changedFiles(base?: string): string[] {
  const compare = base === undefined ? [] : [
    execFileSync("git", ["rev-parse", "--verify", "--end-of-options", `${base}^{commit}`], { cwd: root, encoding: "utf8" }).trim(),
  ];
  const diff = ["diff", "--name-only", "--no-renames", "-z"];
  return [...new Set([
    ...gitPaths([...diff, "--cached", ...compare, "--"]),
    ...gitPaths([...diff, ...compare, "--"]),
    ...gitPaths(["ls-files", "--others", "--exclude-standard", "-z"]),
  ])].sort();
}

export function planVerification(changed: string[], all = false) {
  const tests = readdirSync(join(root, "tests")).filter(name => name.endsWith(".test.mjs"));
  const scripts = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts as Record<string, string>;
  const unit = new Set<string>();
  const browser = new Set<string>();
  const broad: string[] = [];
  let privacy = all;
  let cloud = all;
  for (const path of changed) {
    const matches = routes.filter(([pattern]) => pattern.test(path));
    for (const [, pattern, suites] of matches) {
      if (pattern) for (const name of tests.filter(name => pattern.test(name))) unit.add(name);
      for (const suite of suites) browser.add(`test:${suite}`);
    }
    if (/^(?:bin\/|skills\/|\.claude-plugin\/|scripts\/(?:package-release|privacy-check)\.mjs$|package(?:-lock)?\.json$)/.test(path)) privacy = true;
    if (/^(?:services\/cloud\/|lib\/(?:telemetry-contract|locales)\.mjs$)/.test(path)) cloud = true;
    if (path === "lib/locales.mjs" || /^package(?:-lock)?\.json$/.test(path)) {
      broad.push(path);
    } else if (matches.length) {
      continue;
    } else if (/^tests\/[^/]+\.test\.mjs$/.test(path) && tests.includes(path.slice(6))) {
      unit.add(path.slice(6));
    } else {
      const suite = Object.keys(scripts).find(name => name.startsWith("test:") && scripts[name].split(" ").includes(path));
      if (suite) browser.add(suite);
      else if (!/\.md$|^\.gitignore$/.test(path)) broad.push(path);
    }
  }
  if (all || broad.length) {
    for (const name of tests) unit.add(name);
    privacy = true;
  }
  const checks = [["run", "check:fast"]];
  if (privacy) checks.push(["run", "check:privacy"]);
  if (cloud) checks.push(["run", "check", "--prefix", "services/cloud"]);
  return {
    changed: [...changed].sort(),
    checks,
    unitTests: [...unit].sort().map(name => `tests/${name}`),
    browser: all || broad.length ? ["test:shards"] : [...browser].sort(),
    broad,
  };
}

if (isMain(import.meta.url)) {
  const { values } = parseArgs({ options: {
    base: { type: "string" }, json: { type: "boolean" }, plan: { type: "boolean" },
    run: { type: "boolean" }, all: { type: "boolean" }, "with-browser": { type: "boolean" },
  } });
  if (values.plan && values.run) throw Error("Choose either --plan or --run.");
  const plan = planVerification(changedFiles(values.base), values.all);
  if (values.json) {
    console.log(JSON.stringify(plan, null, 2));
  } else {
    console.log(`Changed files (${plan.changed.length}): ${plan.changed.join(", ") || "none"}`);
    if (plan.broad.length) console.log(`Full verification selected for shared or unmapped changes: ${plan.broad.join(", ")}`);
    console.log(`Local gate: npm ${plan.checks[0].join(" ")}`);
    console.log(`Unit tests (${plan.unitTests.length}): ${plan.unitTests.join(", ") || "none"}`);
    console.log(`Follow-up gates: ${[...plan.checks.slice(1).map(args => `npm ${args.join(" ")}`), ...plan.browser.map(suite => `npm run ${suite}`)].join(", ") || "none"}`);
    if (!values.plan) {
      await runCommand("npm", plan.checks[0]);
      if (plan.unitTests.length) await runCommand(process.execPath, ["--test", ...plan.unitTests]);
      if (values.all || values["with-browser"]) {
        for (const args of plan.checks.slice(1)) await runCommand("npm", args);
        if (plan.browser.includes("test:shards")) await runCommand("npm", ["run", "test:shards"]);
        else if (plan.browser.length) await runSuites(plan.browser);
      }
    }
  }
}
