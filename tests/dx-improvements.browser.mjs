import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { startCanvas } from "../lib/server.mjs";
import { globalsKey } from "../lib/globals.mjs";

const root = await mkdtemp(join(tmpdir(), "agent-canvas-dx-"));
const configPath = join(root, "canvas.config.mjs");
const source = join(root, "screen.txt");
const requests = join(root, "requests.txt");

const catalog = [
  { id: "remote", title: "Offscreen example", group: "other", viewport: { width: 1440, height: 900 } },
  { id: "home", title: "Account home", group: "app", viewport: { width: 390, height: 700 } },
  { id: "invite", title: "Invite modal", group: "app", viewport: { width: 820, height: 700 }, vp: "tablet" },
  { id: "preferences", title: "Preferences sheet", group: "app", viewport: { width: 1440, height: 900 } },
  { id: "locked", title: "Theme transition", group: "app", viewport: { width: 390, height: 700 }, lockGlobals: true, theme: "dark", locale: "en" },
];

function config(renamed = false, legacy = false) {
  return `
import { appendFile, readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
export default {
  title: "Canvas DX fixture",
  groups: [{ id: "app", title: "Account" }, { id: "other", title: "Reference" }],
  catalog: ${JSON.stringify(renamed ? catalog.map(screen => screen.id === "home" ? { ...screen, title: "Updated account home" } : screen) : catalog)},
  globals: { locale: { options: [{value:"en",label:"English"},{value:"fr",label:"Français"}] }, density: { label:"Density", options:["standard","compact"] } },
  watchPaths: ["screen.txt"],
  concurrency: 1,
  flows: [
    { from: "home", to: "invite", label: "Invite people" },
    { from: "home", to: "preferences", trigger: "Preferences", triggerSelector: "#preferences", actionKind: "click" },
  ],
  journeys: [{ id: "invite", kind: "flow", title: "Invite a member", entry: "home", steps: [
    { screen: "invite", title: "Open invitation", actions: [{ type:"click", selector:"#invite", text:"Invite" }] },
  ] }],
  preview: async ({ canvasOrigin }) => ({
    url: ${legacy ? 'screen => canvasOrigin + "/frame?id=" + screen.id' : '(screen, globals) => canvasOrigin + "/frame?" + new URLSearchParams({id:screen.id, ...globals})'},
    async handle(req, res, url) {
      if (url.pathname !== "/frame") return false;
      const id = url.searchParams.get("id"), version = await readFile("SOURCE", "utf8");
      const language = url.searchParams.get("locale") || "en", theme = url.searchParams.get("theme") || "light";
      if (!url.searchParams.has("__canvas_epoch")) {
        await appendFile("REQUESTS", [version, id, theme, language, url.searchParams.get("density")].join(":") + "\\n");
        if (version !== "Before") await delay(id === "remote" ? 650 : 175);
      }
      const modal = id === "invite" ? '<dialog open aria-modal="true" style="position:static;margin:0"><h2>Invite team</h2></dialog>' : '';
      const sheet = id === "preferences" ? '<section role="dialog" aria-modal="false"><h2>Preferences</h2></section>' : '';
      const controls = id === "home" ? '<div style="margin-top:35px"><button id="invite">Invite</button><button id="preferences" style="margin-top:120px;display:block">Preferences</button></div>' : '';
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end('<!doctype html><html><head><style>body{font:18px system-ui;margin:20px;background:#eef8fb}html[data-theme=dark] body{background:#182331;color:white}button,input{font:inherit}</style></head><body>' +
        '<h1>' + version + ' · ' + id + '</h1><p data-url-globals>' + theme + '/' + language + '</p>' +
        '<label>Draft<input></label>' + controls + modal + sheet +
        '<output data-context></output><output data-event></output><script>' +
        'document.querySelector("[data-context]").textContent = navigator.language + "/" + (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");' +
        'window.addEventListener("agent-canvas:globals", e => {document.querySelector("[data-event]").textContent = e.detail.theme + "/" + e.detail.locale});' +
        'setTimeout(() => { document.documentElement.dataset.reviewReady = "true"; }, 175);</script></body></html>');
      return true;
    }
  })
};`.replace('"SOURCE"', JSON.stringify(source)).replace('"REQUESTS"', JSON.stringify(requests));
}

const waitFor = async (predicate, message) => {
  for (let time = 0; time < 15000; time += 50) {
    const value = await predicate();
    if (value) return value;
    await delay(50);
  }
  assert.fail(message);
};
const fixtureLog = async () => (await readFile(requests, "utf8")).trim().split("\n").filter(Boolean);
const transforms = page => page.locator(".react-flow__viewport").evaluate(node => node.style.transform);
const frame = (page, id) => page.frameLocator(`iframe[data-screen="${id}"]`);
const heading = (page, id, text) => frame(page, id).getByRole("heading", { name: text });
const overview = (page, id) => page.frameLocator("iframe[data-overview]").locator(`[data-preview="${id}"]`);
const ready = page => page.locator('.review-workspace[data-camera-ready="true"][data-live-ready="true"]').waitFor();
const shown = page => page.locator('.screen-frame[data-visible="true"]').count();

let app, browser, legacyApp;
try {
  await writeFile(source, "Before");
  await writeFile(requests, "");
  await writeFile(configPath, config());
  app = await startCanvas({ root, configPath, port: 0 });
  await app.firstBuild;
  const initial = app.getManifest();
  assert.equal(initial.status, "ready");
  assert.match(initial.screens.home.sharedUrl, /dom-home-r1-[a-f0-9]{16}\.json$/);
  assert.equal(initial.screens.invite.surface, "modal");
  assert.equal(initial.screens.preferences.surface, "sheet");
  assert.ok(initial.screens.home.triggers["#invite"].y < initial.screens.home.triggers["#preferences"].y);
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(app.address);
  await ready(page);
  const bar = page.locator(".workspace-bar");
  assert.ok((await bar.boundingBox()).height <= 52);
  await overview(page, "home").getByText("light/en", { exact: true }).waitFor();
  const settled = async () => { await page.locator('.review-workspace[data-camera-ready="true"]').waitFor(); await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))); };

  // Mixed-viewport groups and per-edge source geometry.
  assert.equal(await page.getByLabel("Flow connections").inputValue(), "actions");
  for (const label of ["Click Invite · Modal", "Click Preferences · Sheet"]) {
    const pill = page.locator(".react-flow__edge-textwrapper").filter({ hasText: label });
    await pill.locator("rect.react-flow__edge-textbg").waitFor();
    assert.equal(await pill.locator("text.react-flow__edge-text").textContent(), label);
  }
  assert.equal(await page.locator(".surface-badge").allTextContents().then(labels => labels.sort().join(",")), "Modal,Sheet");
  await page.locator('.trigger-hotspot[data-trigger="#invite"]').waitFor();
  const handles = await page.locator('[data-id="home"] .flow-source-handle').evaluateAll(items => items.map(item => parseFloat(item.style.top)));
  assert.ok(handles.length === 2 && handles[1] - handles[0] > 70);

  const filter = page.locator(".scope-toolbar .viewport-filter");
  await filter.getByRole("button", { name: "Only Phone" }).click();
  assert.equal(await shown(page), 2);
  assert.equal(await filter.getByRole("checkbox", { name: "All", exact: true }).evaluate(input => input.indeterminate), true);
  assert.equal(await page.locator(".scope-summary").innerText(), "Showing 2 of 5 screens");
  await filter.getByRole("checkbox", { name: "iPad", exact: true }).check();
  assert.equal(await shown(page), 3);
  await filter.getByRole("checkbox", { name: "All", exact: true }).check();
  assert.equal(await shown(page), 5);
  await filter.getByRole("button", { name: "Only Phone" }).click();
  await page.getByLabel("Page scope").selectOption("app");
  await page.locator('button[title="home"]').click();
  await page.locator(".inspector .flow-link").filter({ hasText: "Click Invite · Modal" }).click();
  assert.equal(await page.locator(".inspector code").textContent(), "invite");
  assert.equal(await filter.getByRole("checkbox", { name: "iPad", exact: true }).isChecked(), true);
  await page.getByRole("heading", { name: "Triggered by" }).waitFor();
  await filter.getByRole("checkbox", { name: "All", exact: true }).check();
  await page.getByLabel("Page scope").selectOption("all");

  // App values independently change the preview URL, Chromium context and DOM.
  await bar.getByRole("button", { name: "Dark", exact: true }).click();
  await bar.getByRole("combobox", { name: "App language" }).selectOption("fr");
  await overview(page, "home").getByText("dark/fr", { exact: true }).waitFor();
  await overview(page, "invite").getByText("fr/dark", { exact: true }).waitFor();
  await overview(page, "locked").getByText("dark/en", { exact: true }).waitFor();
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  await bar.getByRole("button", { name: "Panels", exact: true }).click();
  await page.getByRole("combobox", { name: "Density" }).selectOption("compact");
  await waitFor(() => app.getManifest().variants[globalsKey({ theme: "dark", locale: "fr", density: "compact" })]?.status === "ready", "custom global did not settle");
  await bar.getByRole("button", { name: "Panels", exact: true }).click();
  await bar.getByRole("button", { name: "Light", exact: true }).click();
  await bar.getByRole("combobox", { name: "App language" }).selectOption("en");
  await bar.getByRole("button", { name: "Panels", exact: true }).click();
  await page.getByRole("combobox", { name: "Density" }).selectOption("standard");
  await bar.getByRole("button", { name: "Panels", exact: true }).click();
  await overview(page, "home").getByText("light/en", { exact: true }).waitFor();
  assert.equal(app.getManifest().screens.home.sharedUrl, initial.screens.home.sharedUrl);
  assert.equal((await fixtureLog()).filter(line => line === "Before:home:light:en:standard").length, 1);

  // Zoom and then pan without selecting a card, which exercises the old
  // unconditional fit-on-status behavior. Keep a second view on the canvas.
  const passive = await browser.newPage({ viewport: { width: 1280, height: 760 }, reducedMotion: "reduce" });
  await passive.route("**/priority", route => route.fulfill({ status: 204 }));
  let releaseReplacement;
  const replacement = new Promise(resolve => { releaseReplacement = resolve; });
  let replacementRequested = false;
  await passive.route("**/dom-home-r2-*.json", async route => {
    replacementRequested = true;
    await replacement;
    await route.continue();
  });
  await passive.goto(app.address);
  await ready(passive);
  await overview(passive, "home").getByRole("heading", { name: "Before · home" }).waitFor();
  const pane = await passive.locator(".flow-stage").boundingBox();
  await passive.mouse.move(pane.x + 27, pane.y + pane.height / 2);
  await passive.mouse.wheel(-19, -14);
  await passive.waitForTimeout(250);
  const passiveCamera = await transforms(passive);
  await page.getByLabel("Page scope").selectOption("app");
  for (const id of ["invite", "preferences", "home"]) {
    await page.locator(`button[title="${id}"]`).click();
    await bar.getByRole("button", { name: "Interact", exact: true }).click();
    await ready(page);
  }
  await page.evaluate(() => {
    window.peakReloads = 0;
    new MutationObserver(() => {
      const pending = [...document.querySelectorAll('iframe[data-screen][data-ready="false"]')].filter(frame => new URL(frame.src).searchParams.get("__canvas_epoch")?.startsWith("2-"));
      window.peakReloads = Math.max(window.peakReloads, pending.length);
    }).observe(document.querySelector(".flow-stage"), { childList: true, attributes: true, subtree: true, attributeFilter: ["src", "data-ready"] });
  });
  await page.locator(".react-flow__controls-zoomin").click();
  await settled();
  const stage = await page.locator(".flow-stage").boundingBox();
  await page.mouse.move(stage.x + 22, stage.y + stage.height / 2);
  await page.mouse.down();
  await page.mouse.move(stage.x + 51, stage.y + stage.height / 2 + 17, { steps: 5 });
  await page.mouse.up();
  await settled();
  const camera = await transforms(page);
  assert.notEqual(camera, await transforms(passive));
  await page.waitForFunction(() => JSON.parse(sessionStorage.getItem("app-canvas:camera:/:Canvas DX fixture"))?.userMoved === true);
  await page.evaluate(() => { window.canvasIdentity = "same-document"; });

  // While the worker refreshes its prioritized view, both the manifest and
  // the open app retain the old render until the new revision is applied.
  const draft = frame(page, "home").getByLabel("Draft");
  await draft.fill("keep typing");
  await page.waitForTimeout(250); // Let the viewer publish its final camera priority.
  await writeFile(source, "After");
  const pauseIndicator = page.getByText("Paused · Update ready", { exact: true });
  await waitFor(async () => {
    await draft.press("End");
    return pauseIndicator.isVisible();
  }, "the current app did not defer the update");
  const building = await waitFor(() => {
    const state = app.getManifest();
    return state.revision > initial.revision && state.status === "building" && state;
  }, "incremental build did not expose its pending state");
  assert.equal(Object.keys(building.screens).length, catalog.length);
  assert.ok(building.pendingIds.length > 0 && building.progress.done < building.progress.total);
  assert.equal((await fetch(initial.screens.home.sharedUrl)).status, 200);
  assert.equal(await draft.inputValue(), "keep typing");
  assert.equal(await heading(page, "home", "Before · home").count(), 1);
  assert.equal(await transforms(page), camera);
  await waitFor(async () => {
    await draft.press("End");
    return replacementRequested;
  }, "prioritized shared replacement was not requested");
  assert.equal(await overview(passive, "home").getByRole("heading", { name: "Before · home" }).count(), 1);
  assert.equal(await overview(passive, "home").getAttribute("data-ready"), "true");
  releaseReplacement();
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await overview(passive, "home").getByRole("heading", { name: "After · home" }).waitFor();
  assert.equal(await transforms(passive), passiveCamera);
  await heading(page, "home", "After · home").waitFor();
  await ready(page);
  await page.waitForFunction(ids => ids.every(id => {
    const frame = document.querySelector(`iframe[data-screen="${id}"]`);
    return frame?.dataset.ready === "true" && new URL(frame.src).searchParams.get("__canvas_epoch")?.startsWith("2-");
  }), ["home", "invite", "preferences"]);
  const refreshed = app.getManifest();
  assert.ok(await page.evaluate(() => window.peakReloads >= 1 && window.peakReloads <= 2));
  assert.equal(refreshed.runtimeHash, initial.runtimeHash);
  assert.equal(refreshed.projectHash, initial.projectHash);
  assert.notEqual(refreshed.screens.home.sharedUrl, initial.screens.home.sharedUrl);
  assert.equal((await fixtureLog()).find(line => line.startsWith("After:")).split(":")[1], "home");
  assert.equal(await transforms(page), camera);

  // Leave an in-memory draft in the existing app during metadata-only edits.
  await draft.fill("same running frame");
  await page.locator('iframe[data-screen="home"]').evaluate(el => { el.dataset.fixtureInstance = "original"; });
  await writeFile(configPath, config(true));
  await draft.press("End");
  await pauseIndicator.waitFor();
  // With no further interaction, the staged config update applies on idle.
  await pauseIndicator.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Updated account home", exact: true }).waitFor();
  await ready(page);
  assert.equal(await draft.inputValue(), "same running frame");
  assert.equal(await page.locator('iframe[data-screen="home"]').getAttribute("data-fixture-instance"), "original");
  assert.notEqual(app.getManifest().projectHash, refreshed.projectHash);
  assert.equal(app.getManifest().runtimeHash, refreshed.runtimeHash);
  assert.equal(await page.evaluate(() => window.canvasIdentity), "same-document");
  assert.equal(await transforms(page), camera);
  await passive.close();
  await page.reload();
  await ready(page);
  assert.equal(await transforms(page), camera);

  // Controls stay in reach across compact widths, including the 320px floor.
  for (const width of [320, 390, 736, 899, 900, 1024, 1180, 1280, 1512]) {
    await page.setViewportSize({ width, height: 760 });
    await page.locator(".language-picker:visible").waitFor();
    const geometry = await page.evaluate(() => {
      const dock = document.querySelector(".workspace-dock"), picker = document.querySelector(".language-picker").getBoundingClientRect();
      return { document: document.documentElement.scrollWidth, dock: dock.scrollWidth, width: dock.clientWidth, picker: picker.right };
    });
    assert.ok(geometry.document <= width && geometry.dock <= geometry.width + 1 && geometry.picker <= width, `${width}px toolbar overflow: ${JSON.stringify(geometry)}`);
    if (width >= 900) await bar.getByRole("combobox", { name: "App language" }).waitFor();
    else {
      await bar.getByRole("button", { name: "Panels", exact: true }).click();
      await page.locator(".panel-menu").getByRole("combobox", { name: "App language" }).waitFor();
      await bar.getByRole("button", { name: "Panels", exact: true }).click();
    }
  }
  if (process.env.APP_CANVAS_DX_CAPTURE) {
    await mkdir(process.env.APP_CANVAS_DX_CAPTURE, { recursive: true });
    await page.getByRole("button", { name: "Fit all" }).click();
    await settled();
    await page.screenshot({ path: join(process.env.APP_CANVAS_DX_CAPTURE, "desktop.png") });
  }
  assert.deepEqual(errors, []);

  // One-argument adapters receive an immediate bridge/CSS change with no
  // navigations, fresh measurement or loss of their in-memory values.
  const legacyPath = join(root, "legacy.config.mjs");
  await writeFile(legacyPath, config(false, true));
  legacyApp = await startCanvas({ root, configPath: legacyPath, port: 0, watchFiles: false });
  await legacyApp.firstBuild;
  const old = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  await old.goto(legacyApp.address);
  await ready(old);
  await old.getByLabel("Page scope").selectOption("app");
  await old.locator('button[title="home"]').click();
  await old.locator(".workspace-bar").getByRole("button", { name: "Interact", exact: true }).click();
  await ready(old);
  await frame(old, "home").getByLabel("Draft").fill("retain me");
  const measured = (await fixtureLog()).length;
  const liveURL = await old.locator('iframe[data-screen="home"]').getAttribute("src");
  await old.locator(".workspace-bar").getByRole("button", { name: "Dark", exact: true }).click();
  await old.locator(".workspace-bar").getByRole("combobox", { name: "App language" }).selectOption("fr");
  await frame(old, "home").locator('html[data-theme="dark"][lang="fr"]').waitFor();
  assert.equal(await frame(old, "home").locator("[data-event]").textContent(), "dark/fr");
  assert.equal(await frame(old, "home").getByLabel("Draft").inputValue(), "retain me");
  assert.equal(await old.locator('iframe[data-screen="home"]').getAttribute("src"), liveURL);
  await waitFor(() => legacyApp.getManifest().variants[globalsKey({ theme: "dark", locale: "fr", density: "standard" })]?.status === "ready", "bridge-only variant did not acknowledge globals");
  assert.equal((await fixtureLog()).length, measured);
  console.log("PASS: global variants and legacy bridge, viewport comparisons, anchored action flows, persistent camera, prioritized incremental updates and the idle/apply gate.");
} finally {
  await browser?.close();
  await legacyApp?.close();
  await app?.close();
  await rm(root, { recursive: true, force: true });
}
