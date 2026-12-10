import React, { useLayoutEffect } from "react";
import { BaseEdge, getSmoothStepPath } from "@xyflow/react";

const pillWidth = label => Math.max(30, [...(label || "")].reduce((size, char) => size + (char.charCodeAt(0) >= 0x3000 ? 13 : 7.5), 20));

export function FlowEdge({ id, sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition, markerEnd, data, label, selected }) {
  const [path, x, y] = getSmoothStepPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition, offset: 28 + (data.offset || 0), borderRadius: 10 });
  const width = pillWidth(label);
  const report = data.onLabelLayout;
  useLayoutEffect(() => {
    if (label && report) report(id, { x, y });
  }, [id, x, y, label, report]);
  return <g className="action-edge" data-related={data.related}>
    <BaseEdge id={id} path={path} markerEnd={markerEnd} interactionWidth={24} style={{ stroke: data.color, strokeDasharray: data.dashed ? "10 6" : undefined, strokeWidth: selected ? 3.5 : 2.3 }} />
    {label && <g className="react-flow__edge-textwrapper" transform={`translate(${x},${y})`}>
      <rect className="react-flow__edge-textbg" x={-width / 2} y={-13} width={width} height={26} rx={6} fill="white" stroke={data.color} />
      <text className="react-flow__edge-text" x={0} y={0} textAnchor="middle" dominantBaseline="central" fill="#22435e" style={{ fontSize: 13 }}>{label}</text>
    </g>}
  </g>;
}

export function FlowEdgeLabels({ edges, positions, viewport, area }) {
  if (viewport.zoom < 0.24 && !edges.some(edge => edge.data?.related)) return null;
  const scale = Math.min(1, Math.max(0.68, viewport.zoom));
  const items = [];
  for (const edge of edges) {
    if (!edge.label || (viewport.zoom < 0.24 && !edge.data?.related)) continue;
    const pos = positions.get(edge.id);
    if (!pos) continue;
    const sx = pos.x * viewport.zoom + viewport.x, sy = pos.y * viewport.zoom + viewport.y;
    if (sx < -220 || sy < -60 || sx > (area?.width || 2000) + 220 || sy > (area?.height || 2000) + 60) continue;
    items.push({ edge, sx, sy });
  }
  if (!items.length) return null;
  return <div className="flow-label-plane" aria-hidden="true">
    {items.map(({ edge, sx, sy }) => <span key={edge.id} className="flow-label-pill"
      style={{ transform: `translate(${sx}px,${sy}px) translate(-50%,-50%) scale(${scale})`, borderColor: edge.data.color }}>{edge.label}</span>)}
  </div>;
}
