import { useEffect, useMemo, useState } from "react";

const same = (a, b) => a?.url === b?.url && a?.epoch === b?.epoch;

// Keep existing iframes mounted while they wait for one of the two load slots.
export function useFrameSources({ nodes, mounted, states, resets, revision, active, selected, previews }) {
  const desired = useMemo(() => {
    const byId = new Map(nodes.filter(node => node.type === "screen").map(node => [node.id, node.data]));
    const order = new Set([active, selected, ...previews, ...mounted]);
    return [...order].flatMap(id => {
      const data = byId.get(id);
      return mounted.has(id) && data?.url ? [[id, { url: data.url, epoch: `${data.frameRevision ?? revision}-${resets[id] || 0}`, viewport: data.viewport }]] : [];
    });
  }, [nodes, mounted, resets, revision, active, selected, previews]);
  const [sources, setSources] = useState({});
  const [clock, tick] = useState(0);
  useEffect(() => {
    const now = Date.now(), wanted = new Map(desired);
    let remaining = 2, nextWake = Infinity;
    const next = {};
    for (const [id, source] of Object.entries(sources)) {
      if (!wanted.has(id)) continue;
      const viewport = wanted.get(id).viewport;
      next[id] = same(source, wanted.get(id)) && (viewport.width !== source.viewport.width || viewport.height !== source.viewport.height) ? { ...source, viewport } : source;
      const state = states[id];
      if (state?.epoch === source.epoch && (state.ready || state.error)) continue;
      if (source.deadline <= now) continue;
      remaining--;
      nextWake = Math.min(nextWake, source.deadline);
    }
    for (const [id, source] of desired) {
      if (remaining <= 0) break;
      if (same(next[id], source)) continue;
      next[id] = { ...source, deadline: now + 20000 };
      nextWake = Math.min(nextWake, next[id].deadline);
      remaining--;
    }
    if (Object.keys(next).length !== Object.keys(sources).length || Object.keys(next).some(id => next[id] !== sources[id])) setSources(next);
    if (Number.isFinite(nextWake)) {
      const timer = setTimeout(() => tick(value => value + 1), Math.max(0, nextWake - Date.now()));
      return () => clearTimeout(timer);
    }
  }, [desired, states, sources, clock]);
  return sources;
}
