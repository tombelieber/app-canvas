import { spawn } from "node:child_process";
import { writeSync } from "node:fs";

import { once } from "node:events";
import { mkdir, mkdtemp, open, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { root } from "./repo.mts";

const { values } = parseArgs({ options: { json: { type: "boolean" }, locale: { type: "string" } } });
if (values.locale && !["en", "zh-TW"].includes(values.locale)) throw Error("Choose --locale en or zh-TW.");
const base = join(root, ".artifacts/dev");
await mkdir(base, { recursive: true });
const directory = await mkdtemp(join(base, "demo-"));
const log = join(directory, "output.log");
const home = await mkdtemp(join(tmpdir(), "agent-canvas-dev-"));
const file = await open(log, "a");
const args = ["bin/agent-canvas.mjs", "demo", "--port", "0"];
if (values.locale) args.push("--locale", values.locale);

try {
  const child = spawn(process.execPath, args, {
    cwd: root, env: { ...process.env, APP_CANVAS_HOME: home, APP_CANVAS_TELEMETRY: "0" },
    stdio: ["ignore", "pipe", file.fd],
  });
  const stop = () => child.kill("SIGTERM");
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  createInterface({ input: child.stdout }).on("line", line => {
    // A single append fd interleaves the live process logs.
    if (!values.json) console.log(line);
    const url = line.match(/^Agent Canvas: (http:\/\/127\.0\.0\.1:\d+\/\S*)$/)?.[1];
    if (url) {
      if (values.json) console.log(JSON.stringify({ url, port: Number(new URL(url).port), pid: child.pid, log }));
      else console.log(`Demo log: ${log}`);
    }
    // The file stays open until both child streams have closed.
    writeSync(file.fd, `${line}\n`);
  });
  try {
    const [code, signal] = await once(child, "close");
    if (code !== 0 && signal !== "SIGTERM") throw Error(`Demo exited with ${signal ?? code}. See ${log}`);
  } finally {
    process.removeListener("SIGINT", stop);
    process.removeListener("SIGTERM", stop);
  }
} finally {
  await file.close();
  await rm(home, { recursive: true, force: true });
}
