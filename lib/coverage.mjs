// Shared by the CLI gate and the browser. Coverage means authored cases, not
// inferred reachability or proof about an application's production backend.
export const outcomes = { neutral: "一般", success: "成功", failure: "失敗", pending: "等待", warning: "注意" };
export const transitionKinds = new Set(["action", "condition", "recovery", "reference"]);

export const actionLabels = { click: "Click", fill: "Fill", check: "Check", select: "Select", file: "Upload" };
export const surfaceLabels = { modal: "Modal", sheet: "Sheet", overlay: "Overlay", drawer: "Drawer" };

export function describeFlowEdge(edge, targetScreen, translate = value => value, sourceMeasurement) {
  const action = actionLabels[edge.actionKind] || (edge.trigger || edge.triggerSelector ? "Click" : "");
  const controls = sourceMeasurement?.triggers || {};
  const measured = Object.hasOwn(controls, edge.triggerSelector) ? controls[edge.triggerSelector].label : undefined;
  const baseTrigger = edge.trigger || (measured && edge.label && !edge.label.toLowerCase().includes(measured.toLowerCase()) ? `${measured} · ${edge.label}` : measured || edge.label || "");
  const surface = surfaceLabels[edge.targetSurface || edge.surface || targetScreen?.surface];
  const label = edge.dismiss ? translate("Dismiss") : action ? translate(action) : "";
  const title = label && baseTrigger && !baseTrigger.toLowerCase().startsWith(label.toLowerCase() + " ") ? `${label} ${baseTrigger}` : baseTrigger || label;
  return [title, surface && translate(surface)].filter(Boolean).join(" · ");
}

export function graphFlows(project) {
  const result = (project.flows || []).map(flow => ({ ...flow }));
  const states = new Map(project.catalog.map(screen => [screen.id, screen]));
  const pair = (from, to) => `${from}:${to}`;
  const byPair = new Map();
  for (const flow of result) {
    const key = pair(flow.from, flow.to);
    if (!byPair.has(key)) byPair.set(key, []);
    byPair.get(key).push(flow);
  }
  for (const journey of project.journeys || []) {
    if (journey.kind === "case") continue;
    let from = journey.entry;
    for (const step of journey.steps) {
      if (from !== step.screen) {
        const key = pair(from, step.screen);
        const action = step.actions.find(action => Object.hasOwn(actionLabels, action.type));
        const inferred = action && { trigger: action.text || step.title, triggerSelector: action.selector, actionKind: action.type };
        const kind = states.get(from)?.outcome === "failure" && states.get(step.screen)?.outcome !== "failure" ? "recovery" : "action";
        const existing = byPair.get(key) || [];
        const matches = existing.filter(flow => !flow.triggerSelector || flow.triggerSelector === action?.selector);
        if (!matches.length && (!existing.length || action)) {
          const edge = { from, to: step.screen, label: step.title, kind, ...inferred };
          result.push(edge);
          byPair.set(key, [...existing, edge]);
        }
        for (const edge of matches) {
          // Preserve explicitly authored transitions. Older conditional fixture
          // links become action edges when backed by a playable journey.
          const upgraded = action && ["condition", "reference"].includes(edge.kind) && !edge.trigger && !edge.triggerSelector && !edge.actionKind;
          if (upgraded) {
            edge.kind = kind;
            edge.label = step.title;
          }
          if (action) {
            const trigger = upgraded || !edge.label ? action.text || step.title : action.text;
            if (trigger !== undefined) edge.trigger ??= trigger;
            edge.triggerSelector ??= action.selector;
            edge.actionKind ??= action.type;
          }
        }
      }
      from = step.screen;
    }
  }
  return result;
}

export function caseCoverage(project) {
  const cases = (project.journeys || []).filter(j => j.kind === "case");
  const checked = new Set(cases.filter(j => j.steps.some(s => s.screen === j.entry && s.actions.some(a => a.type === "expect"))).map(j => j.entry));
  const missing = project.catalog.filter(s => !checked.has(s.id)).map(s => s.id);
  const adjacent = new Map(project.catalog.map(s => [s.id, new Set()]));
  for (const f of graphFlows(project)) { adjacent.get(f.from)?.add(f.to); adjacent.get(f.to)?.add(f.from); }
  const visited = new Set(), pending = project.catalog.length ? [project.catalog[0].id] : [];
  while (pending.length) { const id = pending.pop(); if (visited.has(id)) continue; visited.add(id); pending.push(...(adjacent.get(id) || [])); }
  return { checked: checked.size, total: project.catalog.length, missing, disconnected: project.catalog.filter(s => !visited.has(s.id)).map(s => s.id), flows: (project.journeys || []).filter(j=>j.kind !== "case").length, cases: cases.length };
}

export function validateCoverage(project) {
  const report = caseCoverage(project);
  if (project.coverage?.requireAllCases && report.missing.length) throw Error(`Missing checked playable case: ${report.missing.join(", ")}`);
  if (project.coverage?.requireConnected && report.disconnected.length) throw Error(`Disconnected state graph: ${report.disconnected.join(", ")}`);
  return report;
}
