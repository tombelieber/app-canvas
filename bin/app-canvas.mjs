#!/usr/bin/env node
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, relative, resolve } from "node:path";
import { resolveConfigPath, resolveProjectRoot, resolveTargetOutput } from "../lib/target-repo.mjs";
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    config: { type: "string" },
    project: { type: "string" },
    "review-only": { type: "boolean" },
    port: { type: "string" },
    locale: { type: "string" },
    version: { type: "boolean" },
    verify: { type: "boolean" },
    check: { type: "boolean" },
    complete: { type: "boolean" },
    "ui-complete": { type: "boolean" },
    "source-root": { type: "string" },
    inventory: { type: "string" },
    target: { type: "string" },
    out: { type: "string" },
    repo: { type: "string" },
    help: { type: "boolean" },
    headless: { type: "boolean" },
    "no-record": { type: "boolean" },
    profile: { type: "string" },
    agent: { type: "boolean" },
    input: { type: "string" },
    label: { type: "string" },
    action: { type: "string" },
    from: { type: "string" },
    to: { type: "string" },
    redacted: { type: "boolean" },
    "allow-text": { type: "string" },
    "allow-ephemeral": { type: "boolean" },
  },
});
// Locale selection applies only to the bundled synthetic demo. Never imply that
// this flag translates a consumer application's real source UI.
if (values.locale !== undefined && positionals[0] !== "demo")
  throw Error("--locale is supported only by agent-canvas demo");
if (values.locale !== undefined && !["en", "zh-TW"].includes(values.locale))
  throw Error("Use agent-canvas demo --locale en|zh-TW");
const demoLocale = values.locale || "en";
if (values.version) {
  console.log(
    JSON.parse(await readFile(new URL("../package.json", import.meta.url)))
      .version,
  );
  process.exit(0);
}
if (values.help) {
  await new Promise(done => process.stdout.write(
    "agent-canvas --config <project.config.mjs> [--port <port>] [--verify | --check | --ui-complete | --complete]\nagent-canvas import <URL> [--repo <repository>] [--out <new-private-directory>] [--port <port>] [--headless] [--no-record]\nagent-canvas import <URL> [--repo <repository>] [--out <new-private-directory>] --agent\nagent-canvas capture-script [--repo <repository>] [--out <new-reader.js>] [--redacted --allow-text <labels.json>]\nagent-canvas capture <directory> --input <snapshot.json> [--label <label>] [--action <observed-action>]\nagent-canvas status <directory>\nagent-canvas link <directory> --from <state-id> --to <state-id> --label <reference-label>\nagent-canvas open <private-project-directory> [--port <port>]\nagent-canvas projects\nagent-canvas recover <recovery-id> [--out <new-directory>]\nagent-canvas backup <directory> --out <new-directory>\nRepository inventories and URL projects default to ui-review/; capture readers default to .artifacts/app-canvas/.\nUnsafe output paths require --allow-ephemeral; writes are checkpointed outside Git in APP_CANVAS_HOME.\nagent-canvas plan [--source-root <repository>] [--out <new-ui-inventory.json>]\nagent-canvas status --inventory <ui-inventory.json>\nagent-canvas populate [--config <project.config.mjs>] [--source-root <repository>] [--verify]\nagent-canvas guide\nagent-canvas discover [--source-root <repository>] [--out <new-inventory.json>]\nagent-canvas pending --inventory <inventory.json>\nagent-canvas demo [--locale en|zh-TW] (default: en; bundled demo only)\nagent-canvas export [--config <config>] [--review-only] --out <new-directory>\nagent-canvas export --project <captured-project-directory> --review-only --out <new-directory>\nagent-canvas browsers\nagent-canvas install --target codex|claude|both\nagent-canvas telemetry on|off|status|dogfood|unknown",
    done,
  ));
  process.exit(0);
}
const telemetryCommand = positionals[0] === "telemetry";
const trackable = !values.check && !values.verify && !values.complete && !values["ui-complete"] && !(positionals[0] === "import" && values.agent) && !["browsers", "discover", "pending", "export", "plan", "status", "guide", "populate", "capture-script", "capture", "link", "projects", "recover", "backup"].includes(positionals[0]);
let telemetry;
if (trackable) {
  const { createTelemetry } = await import("../lib/telemetry.mjs");
  const version = JSON.parse(await readFile(new URL("../package.json", import.meta.url))).version;
  telemetry = await createTelemetry({version, source: process.env.APP_CANVAS_INSTALL_SOURCE || "unknown", surface: positionals[0] === "demo" ? "official_demo" : "real_project"});
  if (!telemetryCommand) await telemetry.notice();
}
if (telemetryCommand) {
  const choice = positionals[1];
  if (choice && !["on", "off", "status", "dogfood", "unknown"].includes(choice)) throw Error("Use agent-canvas telemetry on|off|status|dogfood|unknown");
  if (choice === "on" || choice === "off") await telemetry.setEnabled(choice === "on");
  if (choice === "dogfood" || choice === "unknown") {
    if (!await telemetry.setCohortClass(choice === "dogfood" ? "internal_test" : "unknown")) throw Error("Audience preference could not be saved");
  }
  console.log(`Anonymous usage analytics: ${telemetry.config().enabled ? "enabled" : "disabled"}`);
  console.log(`Usage audience: ${telemetry.config().cohort_class === "internal_test" ? "Dogfood" : "Unknown"}`);
  process.exit(0);
}
if (positionals[0] === "install") {
  const { install } = await import("../lib/install.mjs");
  await install({ target: values.target || "both" });
  await telemetry?.once("install");
  process.exit(0);
}
if (positionals[0] === "browsers") {
  const require = createRequire(import.meta.url);
  const metadata = require.resolve("playwright/package.json");
  const { bin } = JSON.parse(await readFile(metadata, "utf8"));
  const cli = resolve(dirname(metadata), typeof bin === "string" ? bin : bin.playwright);
  const r = spawnSync(process.execPath, [cli, "install", "chromium"], {
    stdio: "inherit",
  });
  process.exit(r.status ?? 1);
}
let app;
try {
  if (["capture-script", "capture", "link", "projects", "recover", "backup"].includes(positionals[0]) || positionals[0] === "status" && positionals.length > 1 || positionals[0] === "import" && values.agent) {
    const { runAgentCommand } = await import("../lib/import/agent-cli.mjs");
    console.log(JSON.stringify(await runAgentCommand(positionals, values)));
  } else if (["import", "open"].includes(positionals[0])) {
    const { runImportCommand } = await import("../lib/import/cli.mjs");
    await runImportCommand(positionals, values, { telemetry });
  } else {
  if (values.complete && (values.check || values.verify || positionals.length)) throw Error("Cannot combine --complete with --check, --verify or another command");
  if (values['ui-complete'] && (values.complete || values.check || values.verify || positionals.length)) throw Error('Cannot combine --ui-complete with other verification modes or commands');
  if (positionals[0] === 'populate' && values.check) throw Error('populate performs fresh UI verification; --check cannot replace it');
  if (['plan', 'status', 'guide'].includes(positionals[0])) {
    const { uiWorklistCommand } = await import('../lib/population-cli.mjs');
    await uiWorklistCommand(positionals[0], values); process.exit(0);
  }
  if (["discover", "pending"].includes(positionals[0])) {
    const { discoverSources } = await import("../lib/inventory.mjs");
    if (positionals[0] === "discover") {
      const { output, sourceRoot } = await resolveTargetOutput({
        sourceRoot: values["source-root"], out: values.out,
        defaultRelative: "ui-review/inventory.json", allowEphemeral: values["allow-ephemeral"],
      });
      await mkdir(dirname(output), { recursive: true });
      const discovery = await discoverSources(sourceRoot, { exclude: [relative(sourceRoot, output)] });
      await writeFile(output, JSON.stringify({ ...discovery, sourceRoot: relative(dirname(output), sourceRoot) || ".", items: [], reviews: [] }, null, 2) + "\n", { flag: "wx" });
      console.log(`Source worklist: ${discovery.files.length} files, ${discovery.obligations.length} pending obligations, ${discovery.issues.length} unresolved sources. ${output}`);
    } else {
      if (!values.inventory) throw Error("pending requires --inventory <inventory.json>");
      const path = resolve(values.inventory), inventory = JSON.parse(await readFile(path, "utf8"));
      if (inventory.version !== 2) throw Error("pending needs a version 2 source discovery worklist");
      const sourceRoot = resolve(dirname(path), inventory.sourceRoot || ".");
      const discovery = await discoverSources(sourceRoot, { exclude: [relative(sourceRoot, path)] });
      const reviewed = new Set((inventory.reviews || []).map(item => item.id));
      const pending = discovery.obligations.filter(item => !reviewed.has(item.id));
      console.log(JSON.stringify({ files: discovery.files.length, total: discovery.obligations.length, pending: pending.length, issues: discovery.issues, next: pending.slice(0, 10) }, null, 2));
    }
    process.exit(0);
  }
  const exporting = positionals[0] === "export";
  if (exporting && !values.out) throw Error("export requires --out <new-directory>");
  if (values.project) {
    if (!exporting || !values["review-only"] || values.config || positionals.length !== 1) throw Error("Use export --project <directory> --review-only --out <new-directory>");
    const { exportImportReview } = await import("../lib/import/export.mjs");
    const result = await exportImportReview({ directory: values.project, outDir: values.out });
    console.log(`Exported ${result.total} captured review screens to ${result.directory}`);
    process.exit(0);
  }
  if (values["review-only"] && !exporting) throw Error("--review-only requires export");
  const demo = positionals[0] === "demo";
  const sourceRoot = values["source-root"];
  const projectRoot = await resolveProjectRoot({ sourceRoot });
  const configPath = demo
    ? demoLocale === "en" ? "examples/stoolsense/canvas.en.config.mjs" : "examples/stoolsense/canvas.config.mjs"
    : await resolveConfigPath(values.config, projectRoot);
  if (values.check) {
    const { loadProject } = await import("../lib/config.mjs");
    const project = await loadProject(configPath, projectRoot);
    console.log(
      `PASS: ${project.title}, ${project.catalog.length} registered cases; ${project.uiCoverageReport ? `${project.uiCoverageReport.screens} pages / ${project.uiCoverageReport.states} UI states reconciled (runtime evidence not yet verified)` : project.sourceCoverageReport ? `${project.sourceCoverageReport.items} source inventory items mapped` : "no source inventory configured (catalog/route checks only)"}`,
    );
    process.exit(0);
  }
  const exportOutput = exporting ? (await resolveTargetOutput({
    sourceRoot, out: values.out, allowEphemeral: values["allow-ephemeral"],
  })).output : undefined;
  let completeProject;
  let population, uiProof;
  const uiComplete = values['ui-complete'] || positionals[0] === 'populate';
  if (positionals[0] === 'populate') {
    const { startCanvas } = await import('../lib/server.mjs');
    const { loadProject } = await import('../lib/config.mjs');
    const { populateProject } = await import('../lib/population-cli.mjs');
    const controller = new AbortController();
    const interrupt = () => controller.abort();
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, interrupt);
    try { population = await populateProject(await loadProject(configPath, projectRoot, { prepare: true }), projectRoot, { signal: controller.signal, async finalize() {
      completeProject = await loadProject(configPath, projectRoot, { uiComplete: true });
      if (await realpath(completeProject.uiCoverageReport.sourceRoot) !== await realpath(resolve(sourceRoot || '.'))) throw Error('UI discovery root does not match the requested original application repository');
      app = await startCanvas({ root: projectRoot, config: completeProject, configPath, port: values.port ? Number(values.port) : 0, watchFiles: false });
      uiProof = await app.verify({ uiComplete: true });
      const report = uiProof.uiDelivery;
      return { digest: report.digest, screens: report.screens, states: report.states, cases: report.cases, transitions: report.transitions, sourceAudit: report.audit };
    } }); }
    finally { for (const signal of ['SIGINT', 'SIGTERM']) process.removeListener(signal, interrupt); }
  }
  if (uiComplete && !population) {
    const { loadProject } = await import('../lib/config.mjs');
    completeProject = await loadProject(configPath, projectRoot, { uiComplete: true });
    if (await realpath(completeProject.uiCoverageReport.sourceRoot) !== await realpath(resolve(sourceRoot || '.'))) throw Error('UI discovery root does not match the requested application repository; use --source-root for the original repository');
  }
  if (values.complete) {
    const { loadProject } = await import("../lib/config.mjs");
    completeProject = await loadProject(configPath, projectRoot, { complete: true });
    if (await realpath(completeProject.sourceCoverageReport.sourceRoot) !== await realpath(resolve(sourceRoot || "."))) throw Error("Source discovery root does not match the requested application repository; use --source-root for the original repository");
    if (typeof completeProject.verify !== "function") throw Error("Complete validation requires a project verify hook with source-linked runtime evidence");
  }
  const { startCanvas, packageRoot } = await import("../lib/server.mjs");
  app ||= await startCanvas({
    telemetry,
    config: completeProject,
    root: demo ? packageRoot : projectRoot,
    configPath,
    port: values.port ? Number(values.port) : exporting ? 0 : undefined,
    watchFiles: !values.verify && !values.complete && !values['ui-complete'] && !exporting,
  });
  const viewerUrl = demo ? new URL(app.address) : null;
  if (viewerUrl) viewerUrl.searchParams.set("lang", demoLocale);
  console.log(`Agent Canvas: ${viewerUrl?.href || app.address}`);
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, async () => {
      await app.close();
      process.exit(0);
    });
  if (exporting) {
    const result = await app.exportStatic({ outDir: exportOutput, reviewOnly: !!values["review-only"] });
    console.log(`Exported ${result.total} ${values["review-only"] ? "review snapshots" : "screens and interactive previews"} to ${result.directory}`);
    await app.close();
  } else if (values.verify || values.complete || uiComplete) {
    const proof = uiProof || await app.verify({ complete: values.complete, uiComplete });
    console.log(
      uiComplete ? `PASS: UI delivery verified — ${proof.uiDelivery.screens} pages, ${proof.uiDelivery.states} states, ${proof.total} canvas cases, ${proof.uiDelivery.transitions} links. Strict source audit: ${proof.uiDelivery.audit.status}.` : values.complete ? `PASS: source population verified, ${proof.total} cases` : `PASS: ${proof.total} registered screens${proof.interactionsVerified ? " and project interactions" : ""} (registered cases only; use --ui-complete for UI delivery or --complete for strict source acceptance)`,
    );
    if (!population || values.verify) await app.close();
  }
  }
} catch (error) {
  console.error(error.message);
  await app?.close();
  process.exitCode = 1;
}
