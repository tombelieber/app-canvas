import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { root } from "./repo.mts";

if (process.env.npm_command !== "pack" && existsSync(join(root, ".git")) && existsSync(join(root, ".githooks"))) {
  const result = spawnSync("git", ["config", "--local", "core.hooksPath", ".githooks"], { cwd: root, encoding: "utf8" });
  if (result.status !== 0) {
    const reason = result.stderr?.trim() || result.error?.message || "git config failed";
    console.error(`Could not register Agent Canvas Git hooks: ${reason}`);
    // Restricted checkouts can still install and run the checks directly.
    if (process.env.npm_lifecycle_event !== "prepare" ||
        !/permission denied|operation not permitted|read-only file system/i.test(reason)) process.exitCode = 1;
  }
}
