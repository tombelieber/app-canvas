import { existsSync } from "node:fs";
import { join } from "node:path";
import { installHooks } from "./harness/src/hooks.mts";
import { root } from "./repo.mts";

// npm also runs prepare when packing or installing directly from a Git tag.
if (process.env.npm_command !== "pack" && existsSync(join(root, ".git")) && existsSync(join(root, ".githooks"))) {
  try {
    installHooks(root);
  } catch (error) {
    if (process.env.npm_lifecycle_event !== "prepare" ||
        !/permission denied|operation not permitted|read-only file system/i.test((error as Error).message)) throw error;
    console.error("Git hooks could not be registered in this read-only checkout.");
  }
}
