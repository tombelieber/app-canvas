import { createHash } from "node:crypto";
import { graphFlows } from "./coverage.mjs";
import { catalogForGlobals, effectiveScreenGlobals, globalsKey, resolveInitialGlobals } from "./globals.mjs";
import { localOrigin } from "./protocol.mjs";
import { measureScreen } from "./measure.mjs";

export function measurementQueue({ project, preview, manifest, address, origin, output, browser, snapshots, priority, emit, preserveLive }) {
  const initial = resolveInitialGlobals(project);
  const initialKey = globalsKey(initial);
  const selectors = new Map();
  for (const edge of graphFlows(project)) if (edge.triggerSelector) {
    if (!selectors.has(edge.from)) selectors.set(edge.from, new Map());
    const outgoing = selectors.get(edge.from);
    if (!outgoing.has(edge.triggerSelector)) outgoing.set(edge.triggerSelector, { selector: edge.triggerSelector, label: edge.trigger });
  }
  const jobs = new Set();
  const abort = new AbortController();
  let ordered = [], orderedFor;
  const variants = new Map();
  const previousVariants = { ...manifest.variants };
  const concurrency = Math.max(1, Math.min(Math.trunc(project.concurrency) || 3, 6));
  let active = 0, closed = false, started = false, complete, defaultReady = false;
  const done = new Promise(resolve => { complete = resolve; });
  const base = { status: "building", screens: manifest.screens, progress: manifest.progress, pendingIds: manifest.pendingIds, errors: manifest.measurementErrors };
  const pending = new Map([[base, new Set(base.pendingIds)]]);
  function add(batch, scenario, values, key, measuredUrl) {
    let url, error;
    try {
      url = measuredUrl ?? preview.url(scenario, values);
      if (localOrigin(url) !== origin) throw Error("Global preview URLs must use the original preview origin");
    } catch (cause) { error = cause.message; }
    const job = { batch, scenario, values, key, url, error };
    jobs.add(job); orderedFor = null;
  }
  for (const scenario of project.catalog) add(base, scenario, effectiveScreenGlobals(scenario, initial, project, initial), initialKey);
  function publish(batch, job, result) {
    const previous = batch.screens[job.scenario.id];
    if (result.error) batch.errors[job.scenario.id] = result.error;
    if (!result.error || !previous || previous.error) {
      const epoch = preserveLive && previous?.url === result.url && !previous.error ? previous.frameRevision : `${manifest.revision}-${createHash("sha256").update(job.key).digest("hex").slice(0, 12)}`;
      batch.screens[job.scenario.id] = { ...result, frameRevision: epoch };
    }
    const ids = pending.get(batch);
    ids.delete(job.scenario.id);
    batch.progress.done++;
    if (batch === base && result.themeMedia && !result.error) {
      for (const [key, variant] of variants) {
        const candidate = variant.bridgeOnly.get(job.scenario.id);
        if (!candidate) continue;
        variant.bridgeOnly.delete(job.scenario.id);
        variant.status = "building";
        pending.get(variant).add(job.scenario.id);
        variant.progress.total++;
        add(variant, job.scenario, candidate.values, key, candidate.url);
      }
    }
    const focused = priority();
    const urgent = job.scenario.id === focused.activeId || job.scenario.id === focused.focusedId || focused.visibleIds?.includes(job.scenario.id);
    if (!ids.size) {
      batch.status = Object.keys(batch.errors).length ? "error" : "ready";
      if (batch === base) {
        defaultReady = true;
        manifest.status = batch.status;
        manifest.updatedAt = new Date().toISOString();
        complete();
      }
    }
    emit(urgent || !ids.size);
  }
  function run(job) {
    active++;
    const artifactKey = createHash("sha256").update(job.key).digest("hex").slice(0, 16);
    const viewport = job.scenario.viewport || project.viewport || { width: 390, height: 844 };
    const measure = async () => {
      if (job.error) return { ...viewport, error: job.error };
      if (!snapshots) return { ...viewport, url: job.url, surface: job.scenario.surface };
      return measureScreen({
        browser: await browser(), signal: abort.signal, project, scenario: job.scenario,
        preview: { url: () => job.url }, address, output, globals: job.values,
        revision: manifest.revision, variantKey: artifactKey, expectedOrigin: origin,
        selectors: [...selectors.get(job.scenario.id)?.values() || []],
      });
    };
    measure().catch(error => ({ ...viewport, url: job.url, error: error.message })).then(result => {
      if (!closed && pending.has(job.batch)) publish(job.batch, job, result);
    }).finally(() => { active--; pump(); });
  }
  function pump() {
    if (!started || closed || active >= concurrency || !jobs.size) return;
    const hints = priority();
    if (orderedFor !== hints) {
      const visible = new Map((hints.visibleIds || []).map((id, index) => [id, index + 2]));
      const filtered = new Set(hints.filteredIds);
      const rank = id => id === hints.activeId ? 0 : id === hints.focusedId ? 1 : visible.get(id) ?? (filtered.has(id) ? visible.size + 2 : visible.size + 3);
      // Reverse stable ties so consuming from the tail keeps catalog order.
      ordered = [...jobs].sort((a, b) => rank(a.scenario.id) - rank(b.scenario.id) || Number(b.key === hints.key) - Number(a.key === hints.key)).reverse();
      orderedFor = hints;
    }
    while (active < concurrency && ordered.length) {
      const job = ordered.pop();
      if (jobs.delete(job)) run(job);
    }
  }
  function request(values) {
    const key = globalsKey(values);
    if (key === initialKey) return;
    if (variants.has(key)) {
      const batch = variants.get(key);
      variants.delete(key); variants.set(key, batch);
      return;
    }
    const screens = Object.create(null);
    const batch = { revision: manifest.revision, status: "building", screens, bridgeOnly: new Map(), pendingIds: [], progress: { done: 0, total: 0 }, errors: Object.create(null) };
    const requested = new Set();
    pending.set(batch, requested);
    for (const scenario of catalogForGlobals(project.catalog, values)) {
      const effective = effectiveScreenGlobals(scenario, values, project, initial);
      const defaults = effectiveScreenGlobals(scenario, initial, project, initial);
      if (globalsKey(effective) === globalsKey(defaults)) continue;
      let url, changed;
      try { url = preview.url(scenario, effective); changed = url !== preview.url(scenario, defaults); } catch { changed = true; }
      const switchesMedia = effective.theme !== defaults.theme;
      const hasMedia = base.screens[scenario.id]?.themeMedia;
      if (!changed && !(snapshots && (preview.measureGlobals === true || switchesMedia && hasMedia))) {
        if (snapshots && switchesMedia && pending.get(base).has(scenario.id)) batch.bridgeOnly.set(scenario.id, { values: effective, url });
        continue;
      }
      const previous = previousVariants[key]?.screens?.[scenario.id];
      if (previous) screens[scenario.id] = previous;
      requested.add(scenario.id);
      add(batch, scenario, effective, key, url);
    }
    batch.pendingIds = [...requested];
    batch.progress.total = requested.size;
    if (!requested.size) batch.status = "ready";
    variants.set(key, batch);
    manifest.variants[key] = batch;
    // Bound inactive caches. Active work is allowed to finish or is discarded
    // when its owning revision is superseded.
    for (const [oldKey, oldBatch] of variants) {
      if (variants.size <= 6) break;
      if (oldBatch === batch) continue;
      for (const job of jobs) if (job.batch === oldBatch) jobs.delete(job);
      variants.delete(oldKey);
      pending.delete(oldBatch);
      delete manifest.variants[oldKey];
    }
    const cached = Object.keys(manifest.variants);
    let excess = cached.length - 6;
    for (const oldKey of cached) {
      if (excess <= 0) break;
      if (!variants.has(oldKey)) { delete manifest.variants[oldKey]; excess--; }
    }
    emit(true);
    pump();
  }
  return {
    done, request,
    start() { started = true; pump(); },
    stop() { closed = true; abort.abort(); jobs.clear(); if (!defaultReady) complete(); },
    snapshot() {
      // Build arrays only when serializing, so marking one screen complete
      // remains constant-time even for very large catalogs.
      return {
        ...manifest,
        pendingIds: [...pending.get(base)],
        variants: Object.fromEntries(Object.entries(manifest.variants).map(([key, { bridgeOnly, ...batch }]) => [key, {
          ...batch, pendingIds: pending.has(manifest.variants[key]) ? [...pending.get(manifest.variants[key])] : batch.pendingIds,
        }])),
      };
    },
  };
}
