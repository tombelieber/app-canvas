import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

function FrameDocument({ id, url, viewport, epoch, runId, interactive, bridge, title, presentation, globals, visible, connected, ready, primary }) {
  const initial = useRef(globals);
  const source = useMemo(() => {
    if (!url) return "about:blank";
    const next = new URL(url, location.href);
    next.searchParams.set("__canvas_epoch", epoch);
    if (initial.current) next.searchParams.set("__canvas_globals", JSON.stringify(initial.current));
    return next.href;
  }, [url, epoch]);
  const ref = useCallback(element => {
    if (connected) bridge.register(id, element, source);
  }, [connected, id, source, bridge.register]);
  const sendGlobals = () => { if (globals) bridge.send(id, { type: "globals", globals }); };
  const globalsKey = JSON.stringify(globals);
  useEffect(() => {
    if (connected) bridge.send(id, { type: "interact", value: interactive, presentation });
  }, [id, connected, interactive, presentation, source, bridge.send]);
  useEffect(() => { if (connected) sendGlobals(); }, [id, connected, globalsKey, source, bridge.send]);
  return <iframe ref={ref} data-screen={primary ? id : undefined} data-ready={!!ready} title={title} name={`app-canvas:${runId}:${id}`} src={source}
    style={{ position: "absolute", inset: 0, width: viewport.width, height: viewport.height, colorScheme: globals?.theme, transform: `scale(${390 / viewport.width})`, transformOrigin: "top left", opacity: visible ? undefined : 0, pointerEvents: interactive && visible ? "auto" : "none" }}
    tabIndex={interactive && visible ? 0 : -1} sandbox="allow-scripts allow-same-origin allow-downloads allow-forms"
    onLoad={() => { if (connected) { bridge.send(id, { type: "interact", value: interactive, presentation }); sendGlobals(); bridge.send(id, { type: "inspect" }); } }} />;
}

export function LiveFrame({ id, url, viewport, epoch, runId, interactive, bridge, title, presentation = false, globals, covered = false }) {
  const [previous, setPrevious] = useState(null);
  const key = `${epoch}:${url}`;
  const ready = bridge.states[id]?.ready && !bridge.states[id]?.error && bridge.states[id]?.epoch === epoch;
  useEffect(() => {
    if (ready) setPrevious(old => old?.key === key ? old : { key, url, viewport, epoch });
  }, [ready, key, url, viewport, epoch]);
  const keepPrevious = !covered && !ready && previous && previous.key !== key;
  const documents = keepPrevious ? [previous, { key, url, viewport, epoch }] : [{ key, url, viewport, epoch }];
  return documents.map(document => {
    const current = document.key === key;
    return <FrameDocument key={document.key} url={document.url} viewport={document.viewport} epoch={document.epoch} id={id} runId={runId} title={title} globals={globals} bridge={bridge}
      connected={current} interactive={current && interactive} presentation={presentation} ready={current && ready}
      visible={current ? !covered && !keepPrevious || !!ready : true} primary={current ? !keepPrevious : true} />;
  });
}
