import { useI18n } from "./i18n.jsx";
import React, { createContext, useContext, useLayoutEffect, useState } from "react";
import { Handle, Position, useUpdateNodeInternals } from "@xyflow/react";
import { LiveFrame } from "./LiveFrame.jsx";
import { outcomes, surfaceLabels } from "../lib/coverage.mjs";
export const PreviewContext = createContext(null);

function triggerPosition(data, edge) {
  if (!edge.triggerSelector || !Object.hasOwn(data.triggers || {}, edge.triggerSelector)) return null;
  const rect = data.triggers[edge.triggerSelector];
  const x = (rect.x + rect.width / 2) * (data.width || 390);
  const y = (rect.y + rect.height / 2) * (data.triggerHeight || data.viewport.height) * 390 / data.viewport.width;
  return y <= data.height ? { x, y, label: rect.label || edge.trigger || edge.label } : null;
}

// Share the graph transform, with pins above the isolated document plane.
export function TriggerPins({ nodes, previews, edges, viewport }) {
  const drawn = new Set(edges.map(edge => edge.id));
  const hotspots = nodes.filter(node => previews.has(node.id) && node.data.visible && node.data.outgoing?.length);
  if (!hotspots.length) return null;
  return <div className="trigger-plane" aria-hidden="true" style={{ transform: `translate(${viewport.x}px,${viewport.y}px) scale(${viewport.zoom})` }}>
    {hotspots.flatMap(node => node.data.outgoing.filter(edge => drawn.has(edge.id)).map(edge => {
      const point = triggerPosition(node.data, edge);
      return point && <span key={edge.id} className="trigger-hotspot" data-trigger={edge.triggerSelector} title={point.label}
        style={{ left: node.position.x + point.x, top: node.position.y + point.y + 4 }} />;
    }))}
  </div>;
}

function ScreenHandles({ id, data }) {
  const update = useUpdateNodeInternals();
  const outgoing = data.outgoing || [];
  const positions = outgoing.map((edge, index) => 4 + (triggerPosition(data, edge)?.y ?? data.height * (index + 1) / (outgoing.length + 1)));
  const signature = outgoing.map((edge, index) => `${edge.id}:${positions[index]}`).join("|");
  useLayoutEffect(() => { if (signature) update(id); }, [id, signature, update]);
  return <><Handle type="target" position={Position.Left} /><Handle type="source" position={Position.Right} />
    {outgoing.map((edge, index) => <Handle key={edge.id} id={edge.id} type="source" position={Position.Right} className="flow-source-handle" style={{ top: positions[index] }} />)}
  </>;
}

export const ScreenNode = React.memo(function ScreenNode({ id, data }) {
  // Keep handle coordinates registered even when the card body is culled.
  return <><ScreenHandles id={id} data={data} />{!data.shellOnly && <ScreenBody id={id} data={data} />}</>;
});

function DomPreview({ id, url, title, viewport, globals, hidden }) {
  const [current, setCurrent] = useState(null);
  const active = current || url;
  return [...new Set([active, url])].map(source => <iframe key={source} data-preview={source === active ? id : undefined} data-ready={source === current || undefined}
    title={title} src={source} sandbox="allow-scripts" inert tabIndex={-1}
    onLoad={() => { if (source === url) setCurrent(source); }} style={{ position: source !== active ? "absolute" : undefined, opacity: hidden || source !== active ? 0 : undefined, width: viewport.width, height: viewport.height, colorScheme: globals?.theme,
      transform: `scale(${390 / viewport.width})`, transformOrigin: "top left", pointerEvents: "none" }} />);
}

function ScreenBody({ id, data }) {
  const { t } = useI18n();
  const ctx = useContext(PreviewContext), active = ctx.active === id, selected = ctx.selected === id;
  const source = ctx.sources[id], liveReady = ctx.liveReady.has(id), globals = ctx.screenGlobals[id];
  const standalone = !data.nativePreview && ctx.previews.has(id) && data.domUrl && !data.sharedUrl;
  const shared = !!(data.sharedUrl || data.fallbackShared || data.nativePreview);
  const deferred = !source && !data.nativePreview && (!ctx.previews.has(id) || !data.domUrl && !data.sharedUrl);
  const surface = surfaceLabels[data.surface];
  return <article className={`screen-frame ${selected ? "is-selected" : ""} ${active ? "is-interactive" : ""} ${shared && !liveReady ? "shared-preview" : ""}`} data-visible={data.visible} data-outcome={data.screen.outcome || "neutral"} style={{ width: data.width || 390 }}>
    <header className="frame-label" title={data.screen.title}><span>{data.screen.title}</span><small>{surface && <b className="surface-badge">{t(surface)}</b>} {data.screen.outcome && <b className="state-badge" data-outcome={data.screen.outcome}>{t(outcomes[data.screen.outcome])}</b>} {active ? t("LIVE · interacting") : source ? "LIVE" : data.nativePreview ? t("Native preview") : deferred ? t("Load on demand") : "HTML · CSS"}</small></header>
    <div className={`screen-surface ${active ? "nodrag nopan nowheel" : ""}`} style={{ height: data.height }}>
      {data.error ? <div className="render-error">{t("Could not render screen:")}{data.error}</div> :
        <>{standalone && <DomPreview id={id} url={data.domUrl} viewport={data.viewport} title={t("{0} · full UI", data.screen.title)} globals={globals} hidden={liveReady} />}
          {source && <LiveFrame id={id} url={source.url} viewport={source.viewport} epoch={source.epoch} runId={ctx.runId} interactive={active} bridge={ctx.bridge} title={t("{0} · real UI", data.screen.title)} globals={globals} covered={data.nativePreview || ctx.sharedReady?.has(id) || !!standalone} />}
          {!source && ctx.previewErrors[id] ? <div className="render-error">{t(ctx.previewErrors[id])}</div> : data.visible && deferred ? <div className="preview-deferred">{t("Zoom or select to see the full screen")}</div> : null}</>}
    </div>
  </article>;
}
export function GroupNode({ data }) {
  const { t } = useI18n();
  return <div className="board-group"><h2 style={{ color: data.color }}>{data.title} <span>{t("{0} screens", data.count)}</span></h2></div>;
}
