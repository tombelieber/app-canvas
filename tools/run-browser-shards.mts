import { mkdir, mkdtemp, open, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { isMain, root } from "./repo.mts";
import { runCommand } from "./run-command.mts";

type Shard = { name: string, scripts: string[] };
const shards: Shard[] = [
  { name: "dx", scripts: ["test:dx"] },
  { name: "import", scripts: ["test:import"] },
  { name: "review-ref", scripts: ["test:review", "test:reference"] },
  { name: "core-viewer", scripts: ["test:dom", "test:legacy", "test:navigation", "test:height", "test:journeys", "test:queue", "test:file", "test:action-focus"] },
  { name: "demo-live", scripts: ["test:demo", "test:demo-controls", "test:native-overview", "test:native-atlas"] },
  { name: "tablet", scripts: ["test:touch", "test:tablet"] },
  { name: "overview", scripts: ["test:grouping", "test:overview-quality", "test:overview-budget", "test:readiness"] },
  { name: "demo-static", scripts: ["test:static", "test:demo-locales"] },
  { name: "i18n-launch", scripts: ["test:i18n", "test:launch", "test:telemetry"] },
  { name: "onboarding", scripts: ["test:onboarding", "test:population"] },
  { name: "cloud", scripts: ["test:waitlist"] },
];

export function planShards(args: string[]) {
  const { values } = parseArgs({ args, options: {
    shard: { type: "string" }, concurrency: { type: "string", default: "4" },
    list: { type: "boolean" }, json: { type: "boolean" },
  } });
  const concurrency = Number(values.concurrency);
  if (!Number.isSafeInteger(concurrency) || concurrency < 1) throw Error("Shard concurrency must be a positive integer.");
  const names = values.shard === undefined ? shards.map(shard => shard.name) : [...new Set(values.shard.split(","))];
  const selected = names.map(name => {
    const shard = shards.find(item => item.name === name);
    if (!shard) throw Error(`Unknown shard "${name}". Use --list for available shards.`);
    return shard;
  });
  return { concurrency, shards: selected, json: !!values.json, list: !!values.list };
}

async function runShard(shard: Shard, directory: string) {
  const started = performance.now();
  const artifacts = join(directory, shard.name);
  await mkdir(artifacts);
  const log = join(artifacts, "output.log");
  const home = await realpath(await mkdtemp(join(tmpdir(), "agent-canvas-shard-")));
  const output = await open(log, "w");
  const env: NodeJS.ProcessEnv = {
    ...process.env, APP_CANVAS_HOME: home, APP_CANVAS_TEST_STORAGE: home,
    APP_CANVAS_TELEMETRY: "0", APP_CANVAS_TEST_ARTIFACTS: artifacts,
    WRANGLER_SEND_METRICS: "false", WRANGLER_LOG_PATH: join(artifacts, "wrangler.log"),
  };
  // Hosted URLs and externally supplied builds would bypass the local candidate.
  delete env.APP_CANVAS_TEST_URL;
  delete env.APP_CANVAS_TEST_CLI;
  delete env.APP_CANVAS_TEST_PACKAGE;
  delete env.APP_CANVAS_BUDGET_CASES;
  delete env.APP_CANVAS_BUDGET_LIVE;
  delete env.APP_CANVAS_ENGINE;
  delete env.APP_CANVAS_HEADED;
  delete env.APP_CANVAS_HOSTED_DEMO_URL;
  delete env.APP_CANVAS_STATIC_DIR;
  delete env.APP_CANVAS_SITE_URL;
  delete env.APP_CANVAS_DEMO_URL;
  delete env.APP_CANVAS_REVIEW_DIR;
  const run = (args: string[]) => runCommand("npm", args, { env, stdio: ["ignore", output.fd, output.fd] });
  try {
    if (shard.scripts.some(script => ["test:static", "test:demo-locales", "test:launch"].includes(script))) {
      env.APP_CANVAS_STATIC_DIR = join(artifacts, "site");
      if (shard.scripts.some(script => ["test:static", "test:demo-locales"].includes(script))) {
        await run(["run", "build:demo"]);
        await run(["run", "check:privacy", "--", env.APP_CANVAS_STATIC_DIR]);
      } else {
        await runCommand(process.execPath, ["scripts/build-launch.mjs"], { env, stdio: ["ignore", output.fd, output.fd] });
      }
    }
    if (shard.scripts.includes("test:waitlist")) await run(["run", "check", "--prefix", "services/cloud"]);
    for (const script of shard.scripts) {
      if (script === "test:tablet" && process.platform === "linux") {
        await runCommand("xvfb-run", ["-a", "npm", "run", script], {
          env: { ...env, APP_CANVAS_HEADED: "1" }, stdio: ["ignore", output.fd, output.fd],
        });
      } else {
        if (script === "test:tablet") env.APP_CANVAS_HEADED = "1";
        await run(["run", script]);
      }
    }
    return { name: shard.name, ok: true, log, seconds: (performance.now() - started) / 1000 };
  } catch (error) {
    return { name: shard.name, ok: false, log, seconds: (performance.now() - started) / 1000, error: (error as Error).message };
  } finally {
    await output.close();
    await rm(home, { recursive: true, force: true });
  }
}

async function runShards({ shards: selected, concurrency, json }: ReturnType<typeof planShards>) {
  const started = performance.now();
  const base = join(root, ".artifacts/browser-shards");
  await mkdir(base, { recursive: true });
  const directory = await mkdtemp(join(base, "run-"));
  const results: Awaited<ReturnType<typeof runShard>>[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, selected.length) }, async () => {
    while (next < selected.length) {
      const index = next++;
      const shard = selected[index];
      if (!json) console.log(`[${shard.name}] Running ${shard.scripts.join(", ")}`);
      const result = await runShard(shard, directory);
      results[index] = result;
      if (!json) console.log(`[${shard.name}] ${result.ok ? "PASS" : "FAIL"} ${result.seconds.toFixed(2)}s — ${result.log}`);
    }
  }));
  const seconds = (performance.now() - started) / 1000;
  if (json) console.log(JSON.stringify({ concurrency, directory, seconds, results }, null, 2));
  else console.log(`Browser shards completed in ${seconds.toFixed(2)}s. Logs: ${directory}`);
  if (results.some(result => !result.ok)) throw Error("One or more browser shards failed. See the shard logs.");
}

export async function runSuites(scripts: string[]) {
  const selected = shards.map(shard => ({
    name: shard.name, scripts: shard.scripts.filter(script => scripts.includes(script)),
  })).filter(shard => shard.scripts.length);
  const other = scripts.filter(script => !shards.some(shard => shard.scripts.includes(script)));
  for (const script of other) selected.push({ name: script.replace("test:", ""), scripts: [script] });
  await runShards({ ...planShards([]), shards: selected });
}

if (isMain(import.meta.url)) {
  const plan = planShards(process.argv.slice(2));
  if (plan.list) {
    if (plan.json) console.log(JSON.stringify(plan, null, 2));
    else for (const shard of plan.shards) console.log(`${shard.name}: ${shard.scripts.join(", ")}`);
  } else {
    await runShards(plan);
  }
}
