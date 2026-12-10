import { spawn, type SpawnOptions } from "node:child_process";
import { root } from "./repo.mts";

export function runCommand(command: string, args: string[], options: SpawnOptions = {}): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, stdio: "inherit", ...options });
    child.once("error", reject);
    child.once("close", (code, signal) => {
      if (code === 0) resolve();
      else reject(Error(`${command} ${args.join(" ")} exited with ${signal ?? code}`));
    });
  });
}
