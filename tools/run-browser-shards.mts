import { mkdir, mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import { root } from "./repo.mts";
import { runCommand } from "./run-command.mts";

const [name, ...suites] = process.argv.slice(2);
if (!/^[\w-]+$/.test(name ?? "") || !suites.length || suites.some(suite => !/^test:[\w-]+$/.test(suite))) {
  throw Error("Pass a shard name and its test scripts.");
}

const base = join(root, ".artifacts/browser-shards");
await mkdir(base, { recursive: true });
const artifacts = await mkdtemp(join(base, `${name}-`));
const home = await realpath(await mkdtemp(join(tmpdir(), "agent-canvas-shard-")));
console.log(`Browser artifacts: ${artifacts}`);

const env: NodeJS.ProcessEnv = {
  ...process.env, APP_CANVAS_HOME: home, APP_CANVAS_TEST_STORAGE: home,
  APP_CANVAS_TELEMETRY: "0", APP_CANVAS_TEST_ARTIFACTS: artifacts,
  WRANGLER_SEND_METRICS: "false", WRANGLER_LOG_PATH: join(artifacts, "wrangler.log"),
};
// Harness shards isolate HOME. Share the installed browser binaries across shards.
if (!env.PLAYWRIGHT_BROWSERS_PATH && process.platform === "darwin") {
  env.PLAYWRIGHT_BROWSERS_PATH = join(userInfo().homedir, "Library/Caches/ms-playwright");
} else if (!env.PLAYWRIGHT_BROWSERS_PATH && process.platform === "linux") {
  env.PLAYWRIGHT_BROWSERS_PATH = join(env.XDG_CACHE_HOME || join(userInfo().homedir, ".cache"), "ms-playwright");
}
// Hosted URLs and external builds would bypass the local candidate.
for (const key of [
  "TEST_URL", "TEST_CLI", "TEST_PACKAGE", "BUDGET_CASES", "BUDGET_LIVE", "ENGINE", "HEADED",
  "HOSTED_DEMO_URL", "STATIC_DIR", "SITE_URL", "DEMO_URL", "REVIEW_DIR",
]) delete env[`APP_CANVAS_${key}`];

const run = (script: string, ...args: string[]) => runCommand("npm", ["run", script, ...args], { env });
try {
  const buildDemo = suites.includes("test:static") || suites.includes("test:demo-locales");
  if (buildDemo || suites.includes("test:launch")) {
    env.APP_CANVAS_STATIC_DIR = join(artifacts, "site");
    if (buildDemo) {
      await run("build:demo");
      await run("check:privacy", "--", env.APP_CANVAS_STATIC_DIR);
    } else {
      await runCommand(process.execPath, ["scripts/build-launch.mjs"], { env });
    }
  }
  if (suites.includes("test:waitlist")) await run("check:cloud");
  for (const suite of suites) {
    if (suite === "test:tablet") {
      env.APP_CANVAS_HEADED = "1";
      if (process.platform === "linux") {
        await runCommand("xvfb-run", ["-a", "npm", "run", suite], { env });
        continue;
      }
    }
    await run(suite);
  }
} finally {
  await rm(home, { recursive: true, force: true });
}
