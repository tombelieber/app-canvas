import assert from "node:assert/strict";
import test from "node:test";
import {
  appendGlobalsParams, catalogForGlobals, effectiveScreenGlobals, globalsKey, globalsStorageKey,
  normalizeGlobals, normalizeGlobalsConfig, resolveInitialGlobals,
} from "../lib/globals.mjs";
import { publicProject, validateProject } from "../lib/protocol.mjs";

test("a legacy project gets light and dark without an app locale control", () => {
  const project = { catalog: [{ id: "home", lang: "en" }] };
  assert.deepEqual(normalizeGlobalsConfig(project).map(({ id, options }) => [id, options.map(option => option.value)]), [["theme", ["light", "dark"]]]);
  assert.deepEqual(resolveInitialGlobals(project), { theme: "light" });
});

test("descriptors accept project lists, inferred locales and authored controls", () => {
  const project = {
    themes: [{ id: "dark", label: "Night" }, "light"],
    catalog: [{ lang: "en" }, { locale: "ja" }, { globals: { lang: "en" } }],
    globals: { density: { label: "Density", default: "compact", options: ["compact", "roomy"], queryParam: "spacing" } },
  };
  const controls = normalizeGlobalsConfig(project);
  assert.deepEqual(controls.map(({ id, defaultValue }) => [id, defaultValue]), [["theme", "dark"], ["locale", "en"], ["density", "compact"]]);
  assert.deepEqual(controls[1].options.map(option => option.value), ["en", "ja"]);
  assert.deepEqual(normalizeGlobalsConfig({ locales: { fr: "Français", en: "English" } })[1].options, [{ value: "fr", label: "Français" }, { value: "en", label: "English" }]);
  assert.equal(normalizeGlobalsConfig({ globals: { locale: { default: "en" } } })[1].showSingle, true);
  assert.equal(appendGlobalsParams("/app?id=1#form", { theme: "dark", density: "roomy" }, project), "/app?id=1&theme=dark&spacing=roomy#form");
  assert.equal(appendGlobalsParams("http://localhost:6000/?id=en", { locale: "zh-TW" }), "http://localhost:6000/?id=en&locale=zh-TW");
});

test("stored or posted globals use only declared options, and cache keys are canonical", () => {
  const project = { title: "App", locales: ["en", "ja"] };
  const storage = { getItem(key) { assert.equal(key, globalsStorageKey(project)); return '{"theme":"dark","locale":"other","secret":"unused"}'; } };
  assert.deepEqual(resolveInitialGlobals(project, storage), { theme: "dark", locale: "en" });
  assert.deepEqual(resolveInitialGlobals(project, { getItem() { throw Error("blocked"); } }), { theme: "light", locale: "en" });
  assert.deepEqual(normalizeGlobals(project, { theme: 15, locale: "ja" }), { theme: "light", locale: "ja" });
  assert.equal(globalsKey({ theme: "dark", locale: "ja" }), globalsKey({ locale: "ja", theme: "dark" }));
  assert.notEqual(globalsKey({ density: false }), globalsKey({ density: "false" }));
});

test("matching variants replace their base and locked fixtures keep their authored globals", () => {
  const catalog = [
    { id: "home" },
    { id: "home-dark", variantOf: "home", theme: "dark" },
    { id: "home-dark-ja", variantOf: "home", theme: "dark", lang: "ja" },
    { id: "locked", lockGlobals: true, locale: "en" },
    { id: "help-ja", globals: { locale: "ja" } },
  ];
  const project = { catalog, locales: ["en", "ja"] };
  const active = { theme: "dark", locale: "ja" };
  assert.deepEqual(catalogForGlobals(catalog, active).map(screen => screen.id), ["home-dark-ja", "locked", "help-ja"]);
  assert.deepEqual(catalogForGlobals(catalog, resolveInitialGlobals(project)).map(screen => screen.id), ["home", "locked"]);
  assert.deepEqual(effectiveScreenGlobals(catalog[3], active, project), { locale: "en" });
});

test("configuration and screen variant metadata survive the public protocol", () => {
  const screen = { id: "home", group: "app", title: "Home", theme: "dark", lang: "fr", locale: "fr", globals: { density: "compact" }, lockGlobals: true, variantOf: "base", vp: "tablet", viewportLabel: "Portrait", surface: "sheet" };
  const metadata = { globals: { theme: { default: "light" } }, themes: ["light", "dark"], locales: ["en", "fr"], viewports: { tablet: { width: 810, height: 1080 } } };
  const result = publicProject(validateProject({ title: "App", groups: [{ id: "app" }], catalog: [screen], ...metadata }));
  for (const [key, value] of Object.entries(metadata)) assert.deepEqual(result[key], value);
  for (const [key, value] of Object.entries(screen)) assert.deepEqual(result.catalog[0][key], value);
});

test("incremental measurement retains old results and takes new priority at the next slot", async () => {
  const { measurementQueue } = await import("../lib/measurement-queue.mjs");
  const address = "http://127.0.0.1:6106";
  const ids = ["offscreen", "filtered", "visible", "active"];
  const project = { catalog: ids.map(id => ({ id })), concurrency: 1, locales: ["en", "fr"] };
  const manifest = {
    revision: 2, status: "building", variants: {}, pendingIds: ids,
    progress: { done: 0, total: ids.length }, measurementErrors: {},
    screens: Object.fromEntries(ids.map(id => [id, { url: `${address}/frame?id=${id}&locale=en&theme=light`, frameRevision: "1" }])),
  };
  let hints = { visibleIds: ["visible"], filteredIds: ["filtered", "visible", "active"] };
  const starts = [];
  const browser = { async newPage(settings) {
    return {
      addInitScript: async () => {}, on() {}, route: async () => {},
      async goto(url) { starts.push([new URL(url).searchParams.get("id"), settings.locale, settings.colorScheme]); },
      waitForFunction: async () => {},
      async evaluate(_, args) { return args ? { surface: "screen", triggers: {} } : { errors: [], unmocked: [], height: 844 }; },
      close: async () => {},
    };
  } };
  const preview = { url: (screen, values) => appendGlobalsParams(`${address}/frame?id=${screen.id}`, values) };
  let queue;
  const updates = [];
  queue = measurementQueue({ project, preview, manifest, address, origin: address, browser: async () => browser, snapshots: true, priority: () => hints, emit: () => {
    const state = queue.snapshot();
    updates.push(state.pendingIds);
    if (state.progress.done === 1) hints = { ...hints, activeId: "active" };
  } });
  assert.deepEqual(queue.snapshot().pendingIds, ids);
  assert.equal(queue.snapshot().screens.active.frameRevision, "1");
  queue.start();
  await queue.done;
  assert.deepEqual(starts.map(([id]) => id), ["visible", "active", "filtered", "offscreen"]);
  assert.deepEqual(updates[0], ["offscreen", "filtered", "active"]);
  assert.equal(queue.snapshot().status, "ready");
  assert.deepEqual(queue.snapshot().pendingIds, []);
  const variant = { theme: "dark", locale: "fr" };
  const key = globalsKey(variant);
  queue.request(variant);
  const { setImmediate } = await import("node:timers/promises");
  await setImmediate();
  assert.equal(queue.snapshot().variants[key].status, "ready");
  assert.deepEqual(starts.slice(4).map(([, locale, color]) => [locale, color]), Array(4).fill(["fr", "dark"]));
  queue.request(variant);
  queue.request(resolveInitialGlobals(project));
  await setImmediate();
  assert.equal(starts.length, 8);
  queue.stop();
});
