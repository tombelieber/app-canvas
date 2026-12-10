import { join } from "node:path";

export const artifactPath = (...parts) => join(process.env.APP_CANVAS_TEST_ARTIFACTS || ".artifacts", ...parts);
