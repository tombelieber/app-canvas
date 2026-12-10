import { createServer } from "node:http";
import { readFile, mkdir, writeFile, readdir, rm, stat } from "node:fs/promises";
import { watch } from "node:fs";
import { resolve, join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import { build } from "esbuild";
import { chromium } from "playwright";
import { loadProject } from "./config.mjs";
import { validateProject, localOrigin, publicProject } from "./protocol.mjs";
import { createVitePreview } from "./vite.mjs";
import { verifyCanvas, validatePopulationProof } from "./verify.mjs";
import { checkUiCoverage } from "./ui-coverage.mjs";
import { checkSourceCoverage } from "./inventory.mjs";
import { canvasHtml } from "./html.mjs";
import { exportCanvas } from "./static.mjs";
import { bundleNotices } from "./licenses.mjs";
import { measurementQueue } from "./measurement-queue.mjs";
import { effectiveScreenGlobals, globalsKey, normalizeGlobals, resolveInitialGlobals } from "./globals.mjs";
import { bridgeHtml } from "./bridge-html.mjs";
import { overviewDocument } from "../ui/overview-document.js";
import { snapshotStream } from "./snapshot-stream.mjs";
import { validateNativeOverview } from "./native-overview.mjs";

export const packageRoot = fileURLToPath(new URL("..", import.meta.url));
export async function startCanvas({
  config,
  configPath,
  root = process.cwd(),
  port,
  watchFiles = true,
  telemetry = null,
  snapshots = true, // Legacy option: now controls DOM measurement, never images.
} = {}) {
  let project = validateProject(
    config || (await loadProject(configPath, root)),
  );
  const output = join(
    root,
    "node_modules/.cache/app-canvas",
    `run-${randomUUID()}`,
  );
  await mkdir(output, { recursive: true });
  let browser,
    preview,
    closed = false,
    busy = false,
    queued = false,
    timer, emission, cleanup, measurements, previewOrigin, browserLaunch, building,
    hints = {}, configOnly = true;
  const hash = value => createHash("sha256").update(value).digest("hex");
  const getBrowser = () => browser ? Promise.resolve(browser) : browserLaunch ??= chromium.launch({ headless: true }).then(value => browser = value);
  const snapshot = () => measurements?.snapshot() ?? manifest;
  let manifest = {
    revision: 0,
    status: "building",
    total: project.catalog.length,
    screens: {},
  };
  const listeners = new Set(),
    watchers = [];
  const emit = (immediate = true) => {
    if (closed) return;
    if (!immediate) { emission ??= setTimeout(emit, 120); return; }
    clearTimeout(emission); emission = undefined;
    let data;
    const frame = () => data ??= `data: ${JSON.stringify(snapshot())}\n\n`;
    for (const stream of listeners) stream.push(frame);
  };
  const server = createServer(async (req, res) => {
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host || "")) {
      res.writeHead(403);
      res.end("Loopback only");
      return;
    }
    const url = new URL(req.url, "http://127.0.0.1");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    try {
      if (url.pathname === "/telemetry.json") {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(telemetry ? { ...telemetry.config(), local: true } : { enabled: false, configurable: false })); return;
      }
      if (["/telemetry", "/telemetry/preference"].includes(url.pathname)) {
        if (!telemetry || req.method !== "POST" || req.headers.origin !== address || !req.headers["content-type"]?.startsWith("application/json")) { res.writeHead(403);res.end();return; }
        let body = "", size = 0;
        for await (const chunk of req) { size += chunk.length; if (size > 2048) {res.writeHead(413);res.end();return;} body += chunk; }
        let input;try { input = JSON.parse(body); } catch {res.writeHead(400);res.end();return;}
        if (url.pathname.endsWith("preference")) {
          if (typeof input.enabled !== "boolean" || Object.keys(input).length !== 1) {res.writeHead(400);res.end();return;}
          res.writeHead(await telemetry.setEnabled(input.enabled) ? 204 : 503);res.end();return;
        }
        const { sanitizeEvent } = await import("./telemetry-contract.mjs");
        const event = sanitizeEvent(input);
        if (!event || event.id !== telemetry.config().id) {res.writeHead(400);res.end();return;}
        const ok = await telemetry.capture(event.event, event.properties, { event_id: event.event_id, occurred_at: event.occurred_at });
        res.writeHead(ok ? 204 : 503);res.end();return;
      }
      if (url.pathname === "/globals" || url.pathname === "/priority") {
        if (req.method !== "POST" || req.headers.origin !== address || !req.headers["content-type"]?.startsWith("application/json")) {
          res.writeHead(403); res.end(); return;
        }
        let body = "", length = 0;
        for await (const chunk of req) {
          length += chunk.length;
          if (length > 1024 * 1024) { res.writeHead(413); res.end(); return; }
          body += chunk;
        }
        let input;
        try { input = JSON.parse(body); } catch { res.writeHead(400); res.end(); return; }
        if (!input || typeof input !== "object" || Array.isArray(input)) { res.writeHead(400); res.end(); return; }
        const globals = normalizeGlobals(project, input.globals ?? (url.pathname === "/globals" ? input : undefined));
        const key = globalsKey(globals);
        if (url.pathname === "/priority") {
          const id = value => typeof value === "string" ? value : undefined;
          const ids = value => Array.isArray(value) ? value.filter(item => typeof item === "string") : [];
          hints = { activeId: id(input.activeId), focusedId: id(input.focusedId), visibleIds: ids(input.visibleIds), filteredIds: ids(input.filteredIds), key };
        } else measurements?.request(globals);
        res.writeHead(204); res.end(); return;
      }
      if (url.pathname === "/events") {
        res.writeHead(200, {
          "Content-Type": "text/event-stream",
          Connection: "keep-alive",
        });
        const stream = snapshotStream(res, () => listeners.delete(stream));
        listeners.add(stream);
        stream.push(() => `data: ${JSON.stringify(snapshot())}\n\n`);
        return;
      }
      if (url.pathname === "/project.json") {
        res.setHeader("Content-Type", "application/json");
        if (manifest.projectHash) res.setHeader("X-Canvas-Project-Hash", manifest.projectHash);
        res.end(JSON.stringify(publicProject(project)));
        return;
      }
      if (url.pathname === "/manifest.json") {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(snapshot()));
        return;
      }
      if (url.pathname === "/") {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(canvasHtml({ frameOrigin: previewOrigin, assetVersion: manifest.runtimeHash }));
        return;
      }
      const file = url.pathname.match(/^\/assets\/(canvas\.(?:js|css)|frame-bridge\.js|overview\.html|dom-[a-zA-Z0-9_-]+\.(?:html|json))$/);
      if (file) {
        res.setHeader(
          "Content-Type",
          file[1].endsWith("html") ? "text/html; charset=utf-8" : file[1].endsWith("json") ? "application/json" : file[1].endsWith("css") ? "text/css" : "text/javascript",
        );
        res.end(await readFile(join(output, file[1])));
        return;
      }
      const end = res.end.bind(res);
      res.end = (body, ...args) => {
        if (body && String(res.getHeader("Content-Type")).startsWith("text/html")) {
          body = bridgeHtml(String(body), `${address}/assets/frame-bridge.js`, address);
          res.removeHeader("Content-Length");
        }
        return end(body, ...args);
      };
      if (await preview?.handle?.(req, res, url)) return;
      res.writeHead(404);
      res.end("Not found");
    } catch (error) {
      res.writeHead(error.code === "ENOENT" ? 404 : 500);
      res.end("Preview resource unavailable");
    }
  });
  await new Promise((yes, no) => {
    server.once("error", no);
    server.listen(port ?? project.port ?? 6106, "127.0.0.1", yes);
  });
  const address = `http://127.0.0.1:${server.address().port}`;
  try {
    preview = await project.preview({
      root,
      canvasOrigin: address,
      artifactDir: output,
      packageRoot,
      build,
      bridgeHtml: (html) => bridgeHtml(html, `${address}/assets/frame-bridge.js`, address),
      createVitePreview: (options) =>
        createVitePreview({ ...options, root, packageRoot, canvasOrigin: address, bridgePath: join(output, "frame-bridge.js") }),
    });
    previewOrigin = localOrigin(preview.url(project.catalog[0], effectiveScreenGlobals(project.catalog[0], resolveInitialGlobals(project), project)));
  } catch (error) {
    await new Promise((resolve) => server.close(resolve));
    throw error;
  }
  async function pruneArtifacts(revision) {
    clearTimeout(cleanup);
    if (closed) return;
    let next = Infinity;
    const referenced = new Set();
    for (const batch of [manifest, ...Object.values(manifest.variants || {})]) {
      for (const screen of Object.values(batch.screens)) for (const url of [screen.domUrl, screen.sharedUrl]) {
        if (url) referenced.add(url.split("/").at(-1));
      }
    }
    for (const file of await readdir(output)) {
      const match = file.match(/-r(\d+)-[a-f0-9]{16}\.(?:html|json)$/);
      // Keep the previous generation available to in-flight browser requests.
      if (match && Number(match[1]) < revision - 1 && !referenced.has(file)) {
        const path = join(output, file);
        // A client can keep an older revision while the user continues typing.
        const fileInfo = await stat(path).catch(error => { if (error.code !== "ENOENT") throw error; });
        if (!fileInfo) continue;
        const expires = fileInfo.mtimeMs + 120000 - Date.now();
        if (expires <= 0) await rm(path, { force: true });
        else next = Math.min(next, expires);
      }
    }
    if (!closed && Number.isFinite(next)) {
      cleanup = setTimeout(() => {
        void pruneArtifacts(manifest.revision).catch(error => console.error(`Could not clean old previews: ${error.message}`));
      }, next);
      cleanup.unref();
    }
  }
  async function rebuild({ preserveLive = false } = {}) {
    if (busy) {
      queued = queued ? { preserveLive: queued.preserveLive && preserveLive } : { preserveLive };
      return building;
    }
    if (closed) return;
    busy = true;
    building = (async () => {
      try {
        if (configPath) project = await loadProject(configPath, root);
        if (closed) return;
        const previous = snapshot();
        measurements?.stop();
        const pendingIds = project.catalog.map(screen => screen.id);
        const keep = screens => Object.assign(Object.create(null), Object.fromEntries(pendingIds.filter(id => Object.hasOwn(screens, id)).map(id => [id, screens[id]])));
        manifest = {
          ...previous,
          revision: previous.revision + 1,
          projectHash: hash(JSON.stringify(publicProject(project))),
          status: "building",
          total: pendingIds.length,
          screens: keep(previous.screens),
          variants: Object.fromEntries(Object.entries(previous.variants || {}).map(([key, batch]) => [key, { ...batch, screens: keep(batch.screens) }])),
          pendingIds,
          progress: { done: 0, total: pendingIds.length },
          measurementErrors: Object.create(null),
          error: undefined,
          nativeOverviewError: undefined,
        };
        measurements = measurementQueue({
          project, preview, manifest, address, origin: previewOrigin, output, snapshots, preserveLive,
          browser: getBrowser, priority: () => hints, emit,
        });
        emit();
        await preview.build?.(project);
        try {
          manifest.nativeOverview = validateNativeOverview(preview.nativeOverview, project.catalog, address);
        } catch (error) {
          manifest.nativeOverviewError = error.message;
        }
        if (!previous.runtimeHash) await writeFile(join(output, "overview.html"), overviewDocument(randomUUID()));
        await build({ absWorkingDir: packageRoot, entryPoints: ["lib/frame-bridge.js"], bundle: true, format: "iife", target: ["safari16.4"], outfile: join(output, "frame-bridge.js"), logLevel: "silent" });
        const bundle = await build({
          absWorkingDir: packageRoot, entryPoints: ["ui/canvas.jsx"], bundle: true, format: "esm",
          target: ["safari16.4"], outfile: join(output, "canvas.js"),
          define: { "process.env.NODE_ENV": '"production"' }, minify: true, logLevel: "silent", metafile: true,
        });
        await writeFile(join(output, "canvas-LICENSES.txt"), await bundleNotices(bundle.metafile, packageRoot));
        manifest.runtimeHash = createHash("sha256")
          .update(await readFile(join(output, "canvas.js")))
          .update(await readFile(join(output, "canvas.css")))
          .digest("hex");
        manifest.canvasHash = manifest.runtimeHash; // Existing static-build consumers.
        manifest.renderMode = "live";
        if (closed) return;
        emit();
        measurements.start();
        await measurements.done;
        if (closed) return;
        await writeFile(join(output, "manifest.json"), JSON.stringify(snapshot(), null, 2));
        await pruneArtifacts(manifest.revision).catch(error => console.error(`Could not clean old previews: ${error.message}`));
        console.log(`${project.title}: ${manifest.status} ${Object.keys(manifest.screens).length}/${project.catalog.length} · ${address}`);
      } catch (error) {
        measurements?.stop();
        manifest.status = "error";
        manifest.error = error.message;
        emit();
        console.error(error.message);
      }
    })();
    await building;
    busy = false;
    if (queued && !closed) {
      const next = queued;
      queued = false;
      await rebuild(next);
    }
  }
  const firstBuild = rebuild();
  if (watchFiles)
    for (const path of new Set([...(project.watchPaths || []), ...(configPath ? [configPath] : [])])) {
      const watchedPath = resolve(root, path);
      const file = !(await stat(watchedPath)).isDirectory();
      const location = file ? dirname(watchedPath) : watchedPath;
      watchers.push(
        watch(location, { recursive: !file }, (_, filename) => {
          if (file && filename && filename !== basename(watchedPath)) return;
          if (filename && /(^|\/)(node_modules|\.artifacts|dist|\.git)\//.test(filename)) return;
          configOnly &&= !!configPath && (file ? watchedPath : filename && resolve(location, filename)) === resolve(root, configPath);
          clearTimeout(timer);
          timer = setTimeout(() => {
            const preserveLive = configOnly;
            configOnly = true;
            void rebuild({ preserveLive });
          }, 400);
        }),
      );
    }
  async function verify({ complete = false, uiComplete = false } = {}) {
    await firstBuild;
    if (complete && uiComplete) throw Error('Choose UI delivery or strict source audit separately');
    if (complete) {
      project = validateProject({ ...project, coverage: { ...project.coverage, requireSourceInventory: true, requireAllCases: true, requireConnected: true } });
      project.sourceCoverageReport = await checkSourceCoverage(project, root, { complete: true });
      if (typeof project.verify !== "function") throw Error("Complete validation requires source-linked runtime evidence");
    }
    if (uiComplete) {
      project = validateProject({ ...project, coverage: { ...project.coverage, requireAllCases: true, requireConnected: true } });
      project.uiCoverageReport = await checkUiCoverage(project, root);
      if (typeof (project.verifyUi || project.verify) !== 'function') throw Error('UI delivery requires original-runtime state and transition evidence');
    }
    if (manifest.status !== "ready")
      throw Error("Some registered screens failed");
    await getBrowser();
    await verifyCanvas({ browser, address, project });
    const hook = uiComplete ? project.verifyUi || project.verify : project.verify;
    const proof = await hook?.({
      browser,
      canvasOrigin: address,
      preview,
      manifest: snapshot(),
      sourceCoverage: project.sourceCoverageReport,
      uiCoverage: project.uiCoverageReport,
    });
    if (complete) {
      await validatePopulationProof({ root, project, proof });
      const current = await checkSourceCoverage(project, root, { complete: true });
      if (current.digest !== project.sourceCoverageReport.digest) throw Error("Source changed during population verification");
    }
    if (uiComplete) {
      await validatePopulationProof({ root, project: { ...project, sourceCoverageReport: project.uiCoverageReport }, proof: proof?.ui || proof });
      const current = await checkUiCoverage(project, root);
      if (current.digest !== project.uiCoverageReport.digest) throw Error('UI sources or inventory changed during verification');
    }
    return {
      ...snapshot(),
      interactionsVerified: typeof hook === "function",
      ...(uiComplete ? { uiDelivery: project.uiCoverageReport } : {}),
    };
  }
  async function close() {
    closed = true;
    clearTimeout(timer);
    clearTimeout(emission);
    clearTimeout(cleanup);
    measurements?.stop();
    watchers.forEach((w) => w.close());
    listeners.forEach((r) => r.end());
    await building;
    if (browserLaunch) await browserLaunch.catch(() => {});
    await browser?.close();
    await preview.close?.();
    await new Promise((resolve) => server.close(resolve));
  }
  return {
    address,
    firstBuild,
    close,
    verify,
    rebuild,
    getManifest: snapshot,
    async exportStatic({ outDir, reviewOnly = false }) {
      await firstBuild;
      return exportCanvas({ output, outDir, project, preview, manifest: snapshot(), reviewOnly });
    },
  };
}
