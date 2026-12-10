import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { root } from "../tools/repo.mts";
import { runCommand } from "../tools/run-command.mts";
import {
  githubRepo, productSite, readAsset, verifyArchive, verifyHostedSite, verifyLocalInstall, verifyPublicRelease,
} from "../tools/release-proof.mts";

const { positionals, values } = parseArgs({
  allowPositionals: true, options: { "dry-run": { type: "boolean" }, "product-dir": { type: "string" } },
});
const [mode] = positionals;
if (!["check", "site", "release", "all"].includes(mode) || positionals.length !== 1) {
  throw Error("Usage: local-ship.mts <check|site|release|all> [--dry-run] [--product-dir <path>]");
}
const site = mode === "site" || mode === "all";
const release = mode === "release" || mode === "all";
const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const revision = git("rev-parse", "HEAD");
const { version } = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const tag = `v${version}`;
const product = values["product-dir"] || ".artifacts/product";
const remote = `https://github.com/${githubRepo}.git`;
const api = `https://api.github.com/repos/${githubRepo}/releases`;
const project = "agent-canvas-app";
const npm = (...args: string[]) => runCommand("npm", ["run", ...args]);
const deployArgs = ["pages", "deploy", product, "--project-name", project, "--branch", "main", "--commit-hash", revision];
const deploymentArgs = ["pages", "deployment", "list", "--project-name", project, "--environment", "production", "--json"];

function productionDeployments() {
  const output = execFileSync("wrangler", deploymentArgs, { cwd: root, encoding: "utf8" });
  return JSON.parse(output) as Array<{ Id: string, Environment: string, Branch: string, Source: string, Deployment: string }>;
}

if (values["dry-run"]) {
  const steps = [
    site || release ? "Verify the clean candidate, canonical main and publication prerequisites." : "Verify the clean candidate.",
    "npm run check:fast",
    "npm test",
    "npm run check:privacy",
    "claude plugin validate .claude-plugin/plugin.json --strict",
    "claude plugin validate .claude-plugin/marketplace.json --strict",
    "npm run release:pack -- --out <fresh-release-dir>",
    "Verify the packed archive SHA-256, prior-version upgrade and standalone marketplace install.",
    "npm run test:shards",
  ];
  if (site) steps.push(
    "npm run build:product",
    `npm run check:privacy -- ${product}`,
    `wrangler ${deployArgs.join(" ")}`,
    `Verify ${new URL("build.json", productSite)} and run the full hosted demo/reference test.`,
  );
  if (release) {
    if (!site) steps.push(`Verify the existing production build.json and hosted demo for ${revision}.`);
    steps.push(
      `gh release create ${tag} <archive> <SHA256SUMS> --repo ${githubRepo} --verify-tag --title "Agent Canvas ${tag}" --notes-file <release-notes.md>`,
      "Download and verify public assets, then test the public archive, tagged source and Claude marketplace independently.",
    );
  }
  console.log(`Local ship plan for ${tag} at ${revision}\n${steps.map(step => `  ${step}`).join("\n")}`);
  process.exit(0);
}

function verifyCleanSource() {
  if (git("rev-parse", "HEAD") !== revision || git("status", "--porcelain", "--untracked-files=all")) {
    throw Error("Local qualification needs a clean checkout of the exact candidate.");
  }
}
function verifyPublishedSource() {
  verifyCleanSource();
  const rows = git("ls-remote", "--exit-code", remote, "refs/heads/main", `refs/tags/${tag}`, `refs/tags/${tag}^{}`);
  const refs = new Map(rows.split("\n").map(row => {
    const [sha, ref] = row.split(/\s+/);
    return [ref, sha];
  }));
  if (refs.get("refs/heads/main") !== revision) throw Error("Candidate must be the current commit on canonical main.");
  if (release && (refs.get(`refs/tags/${tag}^{}`) || refs.get(`refs/tags/${tag}`)) !== revision) {
    throw Error(`Publish the exact candidate's new ${tag} tag before running the release command.`);
  }
}

async function releasePreflight() {
  const canPublish = execFileSync("gh", ["api", `repos/${githubRepo}`, "--jq", ".permissions.push"], { encoding: "utf8" }).trim();
  if (canPublish !== "true") throw Error(`GitHub credentials must allow releases on ${githubRepo}.`);
  const response = await fetch(`${api}/tags/${tag}`, { signal: AbortSignal.timeout(15_000) });
  if (response.status !== 404) throw Error(response.ok ? `Release ${tag} already exists.` : `GitHub release lookup returned HTTP ${response.status}.`);
}

verifyCleanSource();
if (site || release) verifyPublishedSource();
if (site) {
  if (existsSync(resolve(root, product))) throw Error(`Product build needs a fresh directory. Choose --product-dir; already exists: ${product}`);
  productionDeployments();
}
if (release) await releasePreflight();

const base = join(root, ".artifacts/local-ship");
await mkdir(base, { recursive: true });
const evidence = await mkdtemp(join(base, `${tag}-`));
const packed = join(evidence, "packed");
console.log(`Qualification artifacts: ${evidence}`);
await npm("check:fast");
await runCommand("npm", ["test"]);
await npm("check:privacy");
for (const name of ["plugin", "marketplace"]) {
  await runCommand("claude", ["plugin", "validate", `.claude-plugin/${name}.json`, "--strict"]);
}
await npm("release:pack", "--", "--out", packed);
const archive = await verifyArchive(packed);
const latest = await (await readAsset(`${api}/latest`)).json() as { tag_name: string };
if (!/^v\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(latest.tag_name)) throw Error("No usable previous public release tag.");
await verifyLocalInstall(archive.archive, version, latest.tag_name);
await runCommand("npm", ["run", "test:shards"], { env: { ...process.env, APP_CANVAS_TEST_TARBALL: archive.archive } });
verifyCleanSource();
const receipt = join(evidence, "receipt.json");
const proof = { revision, tag, sha256: archive.sha256, archive: archive.filename, qualification: "passed", site: false, release: false };
const record = () => writeFile(receipt, JSON.stringify(proof, null, 2) + "\n");
await record();

if (site) {
  await runCommand("npm", ["run", "build:product"], { env: {
    ...process.env, APP_CANVAS_TELEMETRY: "0", APP_CANVAS_SITE_URL: productSite.href, AGENT_CANVAS_PRODUCT_DIR: product,
  } });
  await npm("check:privacy", "--", product);
  const build = JSON.parse(await readFile(resolve(root, product, "build.json"), "utf8"));
  if (build.commit !== revision || build.version !== version) throw Error("Product artifact identifies a different candidate.");
  verifyPublishedSource();
  if (release) await releasePreflight();
  const existing = new Set(productionDeployments().map(deployment => deployment.Id));
  await runCommand("wrangler", deployArgs);
  const deployment = productionDeployments().find(row => !existing.has(row.Id) &&
    row.Environment === "Production" && row.Branch === "main" && revision.startsWith(row.Source) && row.Source.length >= 7);
  if (!deployment) throw Error("Cloudflare did not report a new production deployment for the candidate.");
  const live = await verifyHostedSite(revision, version, evidence);
  await writeFile(join(evidence, "cloudflare-deployment.json"), JSON.stringify({ deployment, live }, null, 2) + "\n");
  proof.site = true;
  await record();
}

if (release) {
  if (!site) {
    await verifyHostedSite(revision, version, evidence);
    proof.site = true;
    await record();
  }
  verifyPublishedSource();
  await releasePreflight();
  const rechecked = await verifyArchive(packed);
  if (rechecked.sha256 !== archive.sha256 || rechecked.filename !== archive.filename) throw Error("Archive changed after qualification.");
  await runCommand("gh", ["release", "create", tag, archive.archive, join(packed, "SHA256SUMS"),
    "--repo", githubRepo, "--verify-tag", "--title", `Agent Canvas ${tag}`, "--notes-file", join(packed, "release-notes.md")]);
  const publicOutput = join(evidence, "public");
  await mkdir(publicOutput);
  await verifyPublicRelease(publicOutput, tag, archive);
  verifyPublishedSource();
  proof.release = true;
  await record();
}
console.log(`Verified ${mode} for ${tag} at ${revision}. Receipt: ${receipt}`);
