import { parseArgs } from "node:util";
import { computeAffected, runAffected } from "./harness/src/affected.mts";
import { shell } from "./harness/src/commands.mts";
import { loadHarnessConfig } from "./harness/src/config.mts";
import { root } from "./repo.mts";

const { values } = parseArgs({ options: {
  base: { type: "string" }, json: { type: "boolean" }, plan: { type: "boolean" },
  run: { type: "boolean" }, all: { type: "boolean" }, "with-browser": { type: "boolean" },
} });
if (values.plan && values.run) throw Error("Choose either --plan or --run.");

const shouldRun = values.run || !(values.plan || values.json);
const run = (command: string) => shell(values.json ? `( ${command}\n) >&2` : command, root);

if (values.all) {
  const config = loadHarnessConfig(root);
  const { files } = computeAffected(root, config, values.base);
  const checks = ["check", "check:cloud", "test:shards"];
  const plan = { files, checks, shards: Object.keys(config.shards), fullRecommended: true };
  console.log(values.json ? JSON.stringify(plan, null, 2) : `Full verification: ${checks.join(", ")}`);
  if (shouldRun) {
    for (const check of checks) {
      process.exitCode = run(`npm run ${check}`);
      if (process.exitCode) break;
    }
  }
} else {
  const args: string[] = [];
  if (values.base !== undefined) args.push("--base", values.base);
  if (values.json) args.push("--json");
  if (shouldRun) args.push("--run");
  if (values["with-browser"]) args.push("--e2e");
  process.exitCode = await runAffected(root, args, async () => run("npm run check:fast"));
}
