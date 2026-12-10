import assert from "node:assert/strict";
import test from "node:test";
import { describeFlowEdge, graphFlows } from "../lib/coverage.mjs";
import { describeDocument } from "../lib/dom-preview.mjs";
import { publicProject, validateProject } from "../lib/protocol.mjs";

const catalog = [
  { id: "home", title: "Home", group: "app" },
  { id: "invite", title: "Invite", group: "app", surface: "modal" },
  { id: "settings", title: "Settings", group: "app", surface: "sheet" },
];
const flows = [{ from: "home", to: "invite", label: "Invite people", targetSurface: "modal" },
  { from: "invite", to: "home", trigger: "Cancel", triggerSelector: "#cancel", actionKind: "click", kind: "recovery", dismiss: true }];
const journeys = [
  { id: "invite", kind: "flow", title: "Invite", entry: "home", steps: [
    { screen: "invite", title: "Open invitation", actions: [{ type: "click", selector: "#invite", text: "Invite" }, { type: "expect", selector: "dialog" }] },
    { screen: "settings", title: "Preferences", actions: [{ type: "select", selector: "#role", value: "admin" }] },
  ] },
  { id: "case", kind: "case", title: "Synthetic case", entry: "home", steps: [
    { screen: "settings", title: "Fixture only", actions: [{ type: "expect", selector: "#verify" }] },
  ] },
];

test("journey actions enrich existing and inferred flow edges while preserving authored metadata", () => {
  const project = validateProject({ title: "Flow", catalog, flows, journeys, groups: [{ id: "app" }] });
  const result = graphFlows(publicProject(project));
  assert.deepEqual(result[0], { ...flows[0], trigger: "Invite", triggerSelector: "#invite", actionKind: "click" });
  assert.deepEqual(result[1], flows[1]);
  assert.deepEqual(result[2], { from: "invite", to: "settings", label: "Preferences", kind: "action", trigger: "Preferences", triggerSelector: "#role", actionKind: "select" });
  assert.equal(result.length, 3);
  assert.equal(describeFlowEdge(result[0], catalog[1]), "Click Invite · Modal");
  assert.equal(describeFlowEdge(result[1], catalog[0]), "Dismiss Cancel");
  assert.equal(describeFlowEdge(result[2], catalog[2]), "Select Preferences · Sheet");
  assert.equal(describeFlowEdge({ label: "Review", surface: "overlay" }), "Review · Overlay");
});

test("DOM geometry normalizes visible controls and tolerates stale selectors", async () => {
  const button = {
    getClientRects: () => [1],
    getBoundingClientRect: () => ({ left: 20, top: 40, right: 100, bottom: 80 }),
    getAttribute: name => name === "aria-label" ? "  Invite  member  " : null,
  };
  const document = { querySelectorAll(selector) {
    if (selector === "[") throw Error("Invalid selector");
    return selector === "#invite" || selector.includes(":modal") ? [button] : [];
  } };
  const page = { async evaluate(fn, args) {
    // Keep the DOM fixture local to the serialized browser callback.
    const run = new Function("document", "window", "innerWidth", "getComputedStyle", "args", `return (${fn.toString()})(args)`);
    return run(document, { scrollX: 0, scrollY: 0 }, 200, () => ({ visibility: "visible" }), args);
  } };
  const result = await describeDocument(page, { selectors: ["#invite", "[", "#removed"], height: 200 });
  assert.equal(result.surface, "modal");
  assert.equal(result.triggers["#invite"].x, 0.1);
  assert.equal(result.triggers["#invite"].y, 0.2);
  assert.ok(Math.abs(result.triggers["#invite"].width - 0.4) < 0.00001);
  assert.equal(result.triggers["#invite"].label, "Invite member");
  assert.equal(Object.keys(result.triggers).length, 1);
  assert.equal((await describeDocument(page, { surface: "drawer", selectors: [], height: 200 })).surface, "drawer");
});
