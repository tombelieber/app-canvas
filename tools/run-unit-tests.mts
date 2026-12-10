import { readdirSync } from "node:fs";
import { join } from "node:path";
import { run } from "node:test";
import { spec } from "node:test/reporters";
import { root } from "./repo.mts";

const tests = readdirSync(join(root, "tests")).filter(name =>
  name.endsWith(".test.mjs") && name !== "import-durability.test.mjs");
// Start the heavier isolated files in the first batch while the pool is free.
const first = ["import-store.test.mjs", "populate-runner.test.mjs", "cli.test.mjs"];
const ordered = [...first.filter(name => tests.includes(name)), ...tests.filter(name => !first.includes(name))];
run({ files: ordered.map(name => join(root, "tests", name)), concurrency: true })
  .on("test:fail", () => { process.exitCode = 1; })
  .compose(spec)
  .pipe(process.stdout);
