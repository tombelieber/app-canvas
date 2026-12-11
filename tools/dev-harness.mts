import { mkdtemp, readFile, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { loadHarnessConfig } from "./harness/src/config.mts";
import { LocalProcesses, processAbort } from "./harness/src/process-supervisor.mts";
import { root } from "./repo.mts";

const { values } = parseArgs({ options: { json: { type: "boolean" }, locale: { type: "string" } } });
const locale = values.locale ?? "en";
if (!["en", "zh-TW"].includes(locale)) throw Error("Choose --locale en or zh-TW.");

const app = loadHarnessConfig(root).devApps.demo;
const readyPattern = new RegExp(app.readyPattern!);
const base = join(root, ".artifacts/dev");
await mkdir(base, { recursive: true });
const directory = await mkdtemp(join(base, "demo-"));
const log = join(directory, "output.log");
const abort = processAbort();
const processes = new LocalProcesses(abort.signal);

try {
  const child = processes.runLogged(app.cmd, {
    cwd: root, logPath: log, readyPattern,
    env: { ...process.env, PORT: "0", TOM_HARNESS_RUN_DIR: directory, APP_CANVAS_DEMO_LOCALE: locale },
  });
  await child.ready;
  const url = readyPattern.exec(await readFile(log, "utf8"))![1];
  const port = Number(new URL(url).port);
  if (values.json) console.log(JSON.stringify({ url, port, pid: child.pid, log }));
  else console.log(`Agent Canvas: ${url}\nDemo log: ${log}`);
  const result = await child.exited;
  if (!abort.signal.aborted && result.code !== 0) throw Error(`Demo exited with ${result.signal ?? result.code}. See ${log}`);
} catch (error) {
  if (!abort.signal.aborted) throw error;
} finally {
  abort.close();
  await processes.stop();
  await rm(join(directory, "storage"), { recursive: true, force: true });
}
