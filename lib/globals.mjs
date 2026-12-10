// App globals are independent of the language used by the Canvas chrome.
const scalar = value => ["string", "number", "boolean"].includes(typeof value);
const optionList = input => {
  if (input && !Array.isArray(input) && typeof input === "object") {
    input = Object.entries(input).map(([value, label]) => ({ value, label: typeof label === "string" ? label : label?.label }));
  }
  return (Array.isArray(input) ? input : []).flatMap(item => {
    const value = scalar(item) ? item : item?.value ?? item?.id ?? item?.code ?? item?.locale ?? item?.lang;
    return scalar(value) ? [{ value, label: item?.label ?? item?.title ?? item?.name ?? String(value) }] : [];
  });
};

function screenTags(screen) {
  const locale = screen.locale ?? screen.lang ?? screen.globals?.lang;
  return { ...(screen.theme !== undefined ? { theme: screen.theme } : {}), ...(locale !== undefined ? { locale } : {}), ...screen.globals };
}

export function normalizeGlobalsConfig(project = {}) {
  const configured = project.globals || {};
  const inferred = [...new Set((project.catalog || []).map(screen => screenTags(screen).locale).filter(value => typeof value === "string"))];
  const entries = {
    theme: configured.theme ?? project.themes ?? [{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }],
    ...(configured.locale !== undefined || project.locales !== undefined || inferred.length > 1 ? { locale: configured.locale ?? project.locales ?? inferred } : {}),
    ...configured,
  };
  return Object.entries(entries).flatMap(([id, input]) => {
    if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(id) || input === false && id === "theme") return [];
    const descriptor = input && typeof input === "object" && !Array.isArray(input) ? input : {};
    const fallback = id === "theme" ? project.themes ?? ["light", "dark"] : id === "locale" ? project.locales ?? inferred : [];
    const defaultValue = descriptor.default ?? descriptor.defaultValue ?? (scalar(input) ? input : undefined);
    const provided = descriptor.options ?? descriptor.values ?? descriptor.items ?? (Array.isArray(input) ? input : undefined);
    const mapping = Object.keys(descriptor).length && !["label", "title", "default", "defaultValue", "param", "queryParam"].some(key => Object.hasOwn(descriptor, key)) ? descriptor : null;
    const options = optionList(provided ?? mapping ?? fallback);
    if (scalar(defaultValue) && !options.some(option => option.value === defaultValue)) options.unshift({ value: defaultValue, label: String(defaultValue) });
    if (!options.length) return [];
    return [{
      id, showSingle: id === "locale" && configured.locale !== undefined, label: descriptor.label ?? descriptor.title ?? ({ theme: "Theme", locale: "App language" })[id] ?? id,
      defaultValue: defaultValue ?? options[0].value,
      param: descriptor.param ?? descriptor.queryParam ?? id,
      options: [...new Map(options.map(option => [option.value, option])).values()],
    }];
  });
}

export const globalsStorageKey = project => `app-canvas:globals:${project.title ?? ""}`;

export function normalizeGlobals(project, values, descriptors = normalizeGlobalsConfig(project)) {
  return Object.fromEntries(descriptors.map(control => {
    const option = control.options.find(({ value }) => value === values?.[control.id]);
    return [control.id, option?.value ?? control.defaultValue];
  }));
}

export function resolveInitialGlobals(project, storage) {
  let saved;
  try { saved = JSON.parse(storage?.getItem(globalsStorageKey(project)) ?? "null"); } catch { /* Storage is optional. */ }
  return normalizeGlobals(project, saved);
}

export function effectiveScreenGlobals(screen, activeGlobals, project, defaults = resolveInitialGlobals(project)) {
  const active = { ...defaults, ...activeGlobals };
  const tags = screenTags(screen);
  delete tags.lang;
  // Authored variants and locked transition demos keep their fixture values.
  return screen.lockGlobals ? tags : { ...active, ...tags };
}

export function globalsKey(globals = {}) {
  return JSON.stringify(Object.entries(globals).filter(([, value]) => scalar(value)).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}

export function appendGlobalsParams(url, globals, project) {
  const result = new URL(url, "http://canvas.invalid");
  const descriptors = project ? normalizeGlobalsConfig(project) : [];
  for (const [key, value] of Object.entries(globals || {})) {
    const param = descriptors.find(control => control.id === key)?.param ?? key;
    if (param !== false && scalar(value)) result.searchParams.set(param, String(value));
  }
  if (/^[a-z]+:/i.test(url)) return result.href;
  if (url.startsWith("//")) return `//${result.host}${result.pathname}${result.search}${result.hash}`;
  return `${url.split(/[?#]/, 1)[0]}${result.search}${result.hash}`;
}

export function catalogForGlobals(catalog, globals) {
  const candidates = new Map();
  const matches = screen => Object.entries(screenTags(screen)).filter(([key]) => Object.hasOwn(globals, key));
  for (const screen of catalog) {
    if (screen.lockGlobals) continue;
    const tags = matches(screen);
    if (tags.some(([key, value]) => globals[key] !== value)) continue;
    const family = screen.variantOf || screen.id;
    const prior = candidates.get(family);
    if (!prior || prior.score < tags.length || prior.score === tags.length && screen.id === family) {
      candidates.set(family, { id: screen.id, score: tags.length });
    }
  }
  return catalog.filter(screen => screen.lockGlobals || candidates.get(screen.variantOf || screen.id)?.id === screen.id);
}
