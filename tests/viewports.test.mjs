import assert from "node:assert/strict";
import test from "node:test";
import { classifyViewport, catalogViewports, viewportMatches } from "../lib/viewports.mjs";
import { scopedScreens } from "../lib/pages.mjs";

test("viewport width boundaries and authored names are consistent", () => {
  assert.deepEqual([767, 768, 1199, 1200].map(width => classifyViewport({ width })), [
    { id: "phone", label: "Phone" }, { id: "ipad", label: "iPad" },
    { id: "ipad", label: "iPad" }, { id: "desktop", label: "Desktop" },
  ]);
  assert.equal(classifyViewport({ vp: "tablet", viewport: { width: 1366 } }).id, "ipad");
  assert.equal(classifyViewport({ viewportGroup: "desktop", vp: "tablet" }).id, "desktop");
  assert.equal(classifyViewport({}, { viewport: { width: 1366 } }).id, "desktop");
  assert.equal(classifyViewport({ vp: "portrait" }, { viewports: { portrait: { width: 810, height: 990 } } }).id, "ipad");
});

const catalog = [
  { id: "desktop", pageId: "a", title: "Desktop", feature: "Browse", viewport: { width: 1400, height: 900 } },
  { id: "phone", pageId: "a", title: "Phone", feature: "Browse", viewport: { width: 390, height: 844 } },
  { id: "ipad", pageId: "b", title: "iPad", feature: "Browse", vp: "tablet", viewport: { width: 1180, height: 820 } },
  { id: "phone-alt", pageId: "a", title: "Phone alt", feature: "Browse", viewport: { width: 410, height: 844 } },
];

test("present buckets have ordered counts and reproducible sample dimensions", () => {
  assert.deepEqual(catalogViewports(catalog), [
    { id: "phone", label: "Phone", count: 2, sample: { width: 390, height: 844 } },
    { id: "ipad", label: "iPad", count: 1, sample: { width: 1180, height: 820 } },
    { id: "desktop", label: "Desktop", count: 1, sample: { width: 1400, height: 900 } },
  ]);
});

test("scope applies viewport selection before choosing page and feature representatives", () => {
  assert.deepEqual(scopedScreens(catalog, { page: "a", depth: "1", viewports: new Set(["phone"]) }).map(screen => screen.id), ["phone"]);
  assert.deepEqual(scopedScreens(catalog, { depth: "all", viewports: ["phone", "ipad"] }).map(screen => screen.id), ["phone", "ipad", "phone-alt"]);
  assert.deepEqual(scopedScreens(catalog, { query: "phone", viewports: ["desktop"] }), []);
  assert.deepEqual(scopedScreens(catalog, { depth: "all", viewports: [] }), []);
  assert.deepEqual(scopedScreens(catalog, { depth: "all", viewports: ["all"] }), catalog);
  assert.equal(viewportMatches(catalog[0]), true);
});
