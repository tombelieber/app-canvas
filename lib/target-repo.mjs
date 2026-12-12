import { access } from "node:fs/promises";
import { join, resolve } from "node:path";
import { canonicalLocation, contains, gitRoot } from "./import/location.mjs";

export async function resolveProjectRoot({ sourceRoot, cwd = process.cwd() } = {}) {
  const resolvedCwd = await canonicalLocation(cwd);
  if (!sourceRoot) return resolvedCwd;
  const resolvedSource = await canonicalLocation(resolve(resolvedCwd, sourceRoot));
  return contains(resolvedCwd, resolvedSource) ? resolvedCwd : resolvedSource;
}

export async function resolveTargetOutput({ sourceRoot, out, defaultRelative, allowEphemeral = false, cwd = process.cwd() }) {
  const resolvedSource = await canonicalLocation(resolve(cwd, sourceRoot || "."));
  const projectRoot = await resolveProjectRoot({ sourceRoot, cwd });
  const output = out ? resolve(projectRoot, out) : join(resolvedSource, defaultRelative);
  if (!allowEphemeral) {
    const target = await canonicalLocation(output);
    const project = await canonicalLocation(projectRoot);
    if (!contains(project, target)) {
      const repo = await gitRoot(resolvedSource);
      if (!repo || !contains(repo, target)) throw Error(`Output path must stay inside the target repository (${repo || project}); omit --out for the default repository location or pass --allow-ephemeral to write outside it.`);
    }
  }
  return { sourceRoot: resolvedSource, output };
}

export async function resolveConfigPath(config, projectRoot) {
  if (config !== undefined) return config;
  for (const path of ["canvas.config.mjs", "ui-review/canvas.config.mjs"]) {
    try {
      await access(join(projectRoot, path));
      return path;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return "canvas.config.mjs";
}
