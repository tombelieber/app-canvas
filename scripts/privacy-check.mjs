import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { privacyFindings } from "../tools/harness/src/lint/privacy-safety.mts";
import { walkFiles } from "../tools/harness/src/paths.mts";
import { root } from "../tools/repo.mts";

execFileSync(process.execPath, ["tools/harness/bin/tom-harness.mts", "privacy"], { cwd: root, stdio: "inherit" });

const forbidden = /(^|\/)(?:measurement-guide|\.git|\.artifacts\/privacy-review)(\/|$)/;
const tracked = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
  cwd: root, encoding: "utf8",
}).split("\0");
const failures = tracked.filter(file => forbidden.test(file)).map(file => `${file}: forbidden publication path`);

if (process.argv[2]) {
  const directory = resolve(process.argv[2]);
  if (!lstatSync(directory).isDirectory()) throw Error("Static publication must be a directory.");
  const files = walkFiles(directory, ["."], []);
  for (const file of files) {
    const path = join(directory, file);
    if (lstatSync(path).isSymbolicLink()) failures.push(`${file}: symlink in publication`);
    else if (forbidden.test(file) || /^\.env/i.test(basename(file)) || /\.(?:pem|key|sqlite|db|map)$/i.test(file)) {
      failures.push(`${file}: forbidden publication file`);
    } else {
      const buffer = readFileSync(path);
      if (!buffer.includes(0)) {
        for (const reason of privacyFindings(buffer.toString("utf8"))) failures.push(`${file}: ${reason}`);
      }
    }
  }
  if (!failures.length) console.log(`Static publication privacy passed (${files.length} files, 0 violations). Manual data and image review is still required.`);
}
if (failures.length) throw Error(failures.join("\n"));
