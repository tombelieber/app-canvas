import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../", import.meta.url));
export const isMain = (url: string) => process.argv[1] && resolve(process.argv[1]) === fileURLToPath(url);
