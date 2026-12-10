import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runCommand } from "./run-command.mts";

export const githubRepo = "tombelieber/app-canvas";
export const productSite = new URL("https://agent-canvas-app.pages.dev/");

export async function readAsset(url: URL | string, options: RequestInit = {}) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000), cache: "no-store", ...options });
  if (!response.ok) throw Error(`${response.status} from ${url}`);
  return response;
}

export async function verifyArchive(directory: string) {
  const sums = await readFile(join(directory, "SHA256SUMS"), "utf8");
  const match = /^([a-f0-9]{64})  (tombelieber-agent-canvas-[\w.-]+\.tgz)\n$/.exec(sums);
  if (!match) throw Error("Invalid SHA256SUMS.");
  const [, sha256, filename] = match;
  const archive = join(directory, filename);
  assert.equal(createHash("sha256").update(await readFile(archive)).digest("hex"), sha256, "SHA-256 archive verification");
  return { sha256, filename, archive };
}

type Disposable = { directory: string, env: NodeJS.ProcessEnv };

async function disposable(prove: (fixture: Disposable) => Promise<void>) {
  const directory = await mkdtemp(join(tmpdir(), "agent-canvas-release-"));
  const env = {
    PATH: process.env.PATH, HOME: directory, TMPDIR: process.env.TMPDIR,
    CI: "1", APP_CANVAS_TELEMETRY: "0", APP_CANVAS_HOME: join(directory, "storage"),
    npm_config_cache: join(directory, "npm-cache"),
    CLAUDE_CONFIG_DIR: join(directory, "claude"), GIT_CONFIG_NOSYSTEM: "1", GIT_TERMINAL_PROMPT: "0",
  };
  try {
    await prove({ directory, env });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

async function installPackage(source: string, cwd: string, env: NodeJS.ProcessEnv) {
  const npmMajor = Number(process.env.npm_config_user_agent?.match(/^npm\/(\d+)/)?.[1]);
  const gitAdmission = source.startsWith("github:") && npmMajor >= 12 ? ["--allow-git=root"] : [];
  await runCommand("npm", ["install", "--prefer-offline", "--no-audit", "--no-fund", ...gitAdmission, source], { cwd, env });
  return join(cwd, "node_modules/@tombelieber/agent-canvas");
}

async function verifyInstalled(pkg: string, version: string, { directory, env }: Disposable) {
  const installed = JSON.parse(await readFile(join(pkg, "package.json"), "utf8"));
  assert.equal(installed.version, version);
  const cli = join(pkg, "bin/agent-canvas.mjs");
  await runCommand(process.execPath, [cli, "--version"], { cwd: directory, env });
  await runCommand(process.execPath, [cli, "install"], { cwd: directory, env });
  const expected = await readFile(join(pkg, "skills/agent-canvas/SKILL.md"));
  for (const harness of [".codex", ".claude"]) {
    assert.deepEqual(await readFile(join(directory, harness, "skills/agent-canvas/SKILL.md")), expected);
    const ref = "skills/agent-canvas/references/completion.md";
    assert.deepEqual(await readFile(join(directory, harness, ref)), await readFile(join(pkg, ref)));
  }
}

async function verifyMarketplace(source: string, version: string, expected: string, { directory, env }: Disposable) {
  await runCommand("claude", ["plugin", "marketplace", "add", source], { cwd: directory, env });
  await runCommand("claude", ["plugin", "install", "agent-canvas@agent-canvas"], { cwd: directory, env });
  const cache = join(env.CLAUDE_CONFIG_DIR!, "plugins/cache/agent-canvas/agent-canvas", version);
  const manifest = JSON.parse(await readFile(join(cache, ".claude-plugin/plugin.json"), "utf8"));
  assert.equal(manifest.version, version);
  for (const path of ["SKILL.md", "references/completion.md", "references/url-import.md", "references/sharing.md"]) {
    assert.deepEqual(await readFile(join(cache, "skills/agent-canvas", path)), await readFile(join(expected, "skills/agent-canvas", path)), path);
  }
}

export async function verifyLocalInstall(archive: string, version: string, previousTag: string) {
  await disposable(async fixture => {
    const { directory, env } = fixture;
    const prior = await installPackage(`github:${githubRepo}#${previousTag}`, directory, env);
    await verifyInstalled(prior, previousTag.slice(1), fixture);
    const candidate = await installPackage(archive, directory, env);
    await verifyInstalled(candidate, version, fixture);
    await verifyMarketplace(candidate, version, candidate, fixture);
  });
}

export async function verifyPublicRelease(output: string, tag: string, expected: Awaited<ReturnType<typeof verifyArchive>>) {
  const publicAssets = `https://github.com/${githubRepo}/releases/download/${tag}/`;
  const files = ["SHA256SUMS", expected.filename];
  await Promise.all(files.map(async name => {
    const response = await readAsset(new URL(name, publicAssets));
    await writeFile(join(output, name), Buffer.from(await response.arrayBuffer()), { flag: "wx" });
  }));
  const publicArchive = await verifyArchive(output);
  assert.equal(publicArchive.sha256, expected.sha256, "Published archive differs from qualified artifact");
  await disposable(async fixture => {
    const pkg = await installPackage(publicArchive.archive, fixture.directory, fixture.env);
    await verifyInstalled(pkg, tag.slice(1), fixture);
  });
  await disposable(async fixture => {
    const source = `github:${githubRepo}#${tag}`;
    const pkg = await installPackage(source, fixture.directory, fixture.env);
    await verifyInstalled(pkg, tag.slice(1), fixture);
    await verifyMarketplace(githubRepo, tag.slice(1), pkg, fixture);
  });
}

export async function verifyHostedSite(commit: string, version: string, artifacts: string) {
  const metadata = new URL(`build.json?commit=${commit}`, productSite);
  const build = await (await readAsset(metadata)).json() as { commit: string, version: string, demo: string };
  assert.equal(build.commit, commit, "Public build.json revision");
  assert.equal(build.version, version, "Public build.json version");
  assert.equal(build.demo, new URL("demo/", productSite).href);
  const landing = await (await readAsset(productSite)).text();
  assert.ok(landing.includes(`rel="canonical" href="${productSite.href}"`), "Production canonical");
  const redirect = await fetch(new URL("about/", productSite), { redirect: "manual", signal: AbortSignal.timeout(15_000) });
  assert.equal(redirect.status, 301);
  assert.equal(new URL(redirect.headers.get("location")!, productSite).href, productSite.href);
  const missing = await fetch(new URL(`missing-release-${commit}`, productSite), { signal: AbortSignal.timeout(15_000) });
  assert.equal(missing.status, 404);
  await runCommand("npm", ["run", "test:demo-locales"], { env: {
    ...process.env, APP_CANVAS_TELEMETRY: "0", APP_CANVAS_HOSTED_DEMO_URL: build.demo, APP_CANVAS_TEST_ARTIFACTS: artifacts,
  } });
  return build;
}
