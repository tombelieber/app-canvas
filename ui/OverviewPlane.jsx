import { useI18n } from "./i18n.jsx";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createOverviewLoader, OVERVIEW_LIMIT } from "./overview-loader.js";

export function OverviewPlane({ nodes, viewport, area, previews, mounted, liveScreen, onError, onReady, overrides, globals, focused, sourceRevision }) {
  const { t } = useI18n();
  const frame = useRef(null), latest = useRef(null), jobs = useRef(null), [loaded, setLoaded] = useState(0);
  const originals = useRef(new Map()), priorOverrides = useRef();
  const nonce = useMemo(() => crypto.randomUUID(), []);
  const currentOverrides = useRef(overrides); currentOverrides.current = overrides;
  const source = useMemo(() => new URL(`./overview.html?runtime=${nonce}`, import.meta.url).href, [nonce]);
  const send = useCallback(message => frame.current?.contentWindow?.postMessage({ channel: "app-canvas-overview", token: nonce, ...message }, "*"), [nonce]);
  const sources = useMemo(() => nodes.filter(n => n.type === "screen" && n.data.visible && n.data.sharedUrl && !n.data.nativePreview).map(n => ({ id: n.id, url: n.data.sharedUrl })), [nodes]);
  const sourceKey = JSON.stringify([...sources].sort((a, b) => (a.id === focused ? -2 : previews.has(a.id) ? -1 : 0) - (b.id === focused ? -2 : previews.has(b.id) ? -1 : 0)).slice(0, OVERVIEW_LIMIT).map(source => sourceRevision === undefined ? source : { ...source, url: `${source.url}?revision=${sourceRevision}` }));
  const layout = nodes.filter(n => n.type === "screen" && n.data.visible && (n.data.sharedUrl || n.data.fallbackShared) && !n.data.nativePreview).map(n => ({ id: n.id, x: n.position.x, y: n.position.y, width: n.data.viewport.width, height: n.data.viewport.height, visible: previews.has(n.id) && !mounted.has(n.id) && n.id !== liveScreen }));
  const globalKey = globals ? JSON.stringify(Object.fromEntries(sources.map(({ id }) => [id, globals[id]]))) : "";
  latest.current = { viewport, layout };
  useEffect(() => {
    if (!onReady) return;
    const receive = event => {
      if (event.source !== frame.current?.contentWindow || event.data?.channel !== "app-canvas-overview" || event.data.token !== nonce) return;
      if (typeof event.data.ready === "string") onReady(event.data.ready, true);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [nonce, onReady]);
  useEffect(() => { if (loaded) send({ command: "camera", viewport }); }, [loaded, viewport, send]);
  useEffect(() => { if (loaded) send({ command: "layout", items: layout }); }, [loaded, nodes, previews, mounted, liveScreen, send]);
  useEffect(() => {
    if (!loaded) return;
    const loader = createOverviewLoader({
      async load(source, signal) {
        if (currentOverrides.current?.[source.id]) return currentOverrides.current[source.id];
        const url = new URL(source.url, location.href);
        const response = await fetch(url, { signal });
        if (!response.ok) throw Error("Preview unavailable");
        return response.json();
      },
      show(source, document) {
        if (currentOverrides.current) originals.current.set(source.id, document);
        if (frame.current?.dataset.error === source.id) frame.current.removeAttribute("data-error");
        onError(old => { if (!old[source.id]) return old; const next = { ...old }; delete next[source.id]; return next; });
        send({ command: "document", id: source.id, document: currentOverrides.current?.[source.id] || document });
      },
      evict(id) { originals.current.delete(id); onReady?.(id, false); send({ command: "evict", id }); },
      error(source) {
        if (currentOverrides.current?.[source.id]) return;
        frame.current.dataset.error = source.id;
        onError(old => ({ ...old, [source.id]: "Preview unavailable; select the screen to open the original app." }));
      },
    });
    jobs.current = loader;
    frame.current.removeAttribute("data-error"); onError({});
    send({ command: "camera", viewport: latest.current.viewport });
    send({ command: "layout", items: latest.current.layout });
    return () => loader.close();
  }, [loaded, send, onError, onReady]);
  useEffect(() => {
    if (loaded) jobs.current?.sync(JSON.parse(sourceKey));
  }, [loaded, sourceKey]);
  useEffect(() => { if (loaded && globalKey) send({ command: "globals", values: JSON.parse(globalKey) }); }, [loaded, globalKey, send]);
  useEffect(() => {
    if (!loaded || !overrides) return;
    const prior = priorOverrides.current || {};
    priorOverrides.current = overrides;
    for (const id of new Set([...Object.keys(prior), ...Object.keys(overrides)])) {
      const document = overrides[id] || originals.current.get(id);
      if (document && prior[id] !== overrides[id]) send({ command: "document", id, document });
    }
  }, [loaded, overrides, send]);
  // Keep the iframe outside the transformed graph. An inverse scale produces
  // small final bounds but can still allocate large intermediate WebKit layers.
  return <div className="overview-plane" style={{ width: area.width, height: area.height }}>
    <iframe ref={frame} data-overview title={t("Full UI · shared isolated rendering")} src={source} sandbox="allow-scripts" inert tabIndex={-1} onLoad={() => setLoaded(old => old + 1)} />
  </div>;
}
