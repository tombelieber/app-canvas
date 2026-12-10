const labels = { phone: "Phone", ipad: "iPad", desktop: "Desktop" };

function dimensions(screen, project) {
  if (typeof screen === "number") return { width: screen };
  const explicit = screen?.viewportGroup ?? screen?.vp;
  const presets = project?.viewports;
  const preset = Array.isArray(presets) ? presets.find(item => item.id === explicit || item.name === explicit) : presets?.[explicit];
  return screen?.viewport ?? (screen?.width ? screen : undefined) ?? preset?.viewport ?? preset ?? project?.viewport ?? { width: 390, height: 844 };
}

export function classifyViewport(viewportOrScreen, project) {
  const viewport = dimensions(viewportOrScreen, project);
  const explicit = viewportOrScreen?.viewportGroup ?? viewportOrScreen?.vp ?? (typeof viewportOrScreen === "string" ? viewportOrScreen : undefined);
  const group = typeof explicit === "string" ? explicit.toLowerCase() : undefined;
  const id = group === "tablet" ? "ipad" : Object.hasOwn(labels, group) ? group : viewport.width < 768 ? "phone" : viewport.width < 1200 ? "ipad" : "desktop";
  return { id, label: labels[id] };
}

export function catalogViewports(catalog, project) {
  const buckets = new Map();
  for (const screen of catalog) {
    const bucket = classifyViewport(screen, project);
    if (!buckets.has(bucket.id)) {
      const { width, height } = dimensions(screen, project);
      buckets.set(bucket.id, { ...bucket, count: 0, sample: { width, height } });
    }
    buckets.get(bucket.id).count++;
  }
  return Object.keys(labels).flatMap(id => buckets.has(id) ? [buckets.get(id)] : []);
}

export function viewportMatches(screen, selectedViewports, project) {
  if (!selectedViewports || selectedViewports === "all") return true;
  const selected = selectedViewports instanceof Set ? selectedViewports : new Set(selectedViewports);
  return selected.has("all") || selected.has(classifyViewport(screen, project).id);
}
