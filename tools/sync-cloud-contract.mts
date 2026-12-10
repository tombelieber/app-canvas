import { copyFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "./repo.mts";

for (const file of ["locales.mjs", "telemetry-contract.mjs"]) {
  copyFileSync(join(root, "lib", file), join(root, "services/cloud", file));
}
