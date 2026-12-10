import { useTelemetry } from "./useTelemetry.js";
import { useI18n, I18nProvider } from "./i18n.jsx";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ReactFlow, ReactFlowProvider, Background, Controls, MiniMap, MarkerType, ViewportPortal, useReactFlow, useViewport } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import "./canvas.css";
import { ScreenNode, GroupNode, PreviewContext, TriggerPins } from "./ScreenNode.jsx";
import { layoutScreens } from "./layout.js";
import { cameraFor, screenBounds, overviewBounds } from "./navigation.js";
import { useBridge } from "./useBridge.js";
import { project as initialProject, useManifest } from "./useManifest.js";
import { LiveFrame } from "./LiveFrame.jsx";
import { OverviewPlane } from "./OverviewPlane.jsx";
import { NativeOverviewPlane } from "./NativeOverviewPlane.jsx";
import { useJourney } from "./useJourney.js";
import { JourneyPanel } from "./JourneyPanel.jsx";
import { DemoPlayer } from "./DemoPlayer.jsx";
import { graphFlows, caseCoverage, describeFlowEdge } from "../lib/coverage.mjs";
import { scopedScreens } from "../lib/pages.mjs";
import { journeyPlan } from "../lib/playback.mjs";
import { previewPool, visiblePreviews, renderedNodes } from "./preview-pool.js";
import { usePanelPreferences } from "./usePanelPreferences.js";
import { WorkspaceDock, ScopeToolbar, PageNavigator, Inspector } from "./WorkbenchChrome.jsx";
import { FlowEdge, FlowEdgeLabels } from "./FlowEdge.jsx";
import { catalogForGlobals, effectiveScreenGlobals, globalsKey, globalsStorageKey, normalizeGlobals, normalizeGlobalsConfig, resolveInitialGlobals } from "../lib/globals.mjs";
import { catalogViewports, classifyViewport } from "../lib/viewports.mjs";
import { usePreviewUpdates } from "./usePreviewUpdates.js";
import { useFrameSources } from "./useFrameSources.js";
import { readCamera, saveCamera } from "./camera-storage.js";
import { ImportCanvas } from "./import/Canvas.jsx";
const nodeTypes = { screen: ScreenNode, section: GroupNode };
const minimapColor = n => n.type === "section" ? "#e2e7ec" : "#87a8ad";
const edgeTypes = { flow: FlowEdge };
const runId = crypto.randomUUID();
const initialViewport = { x: 0, y: 0, zoom: .05 };

function Canvas() {
  const { t, locale } = useI18n();
  const analytics = useTelemetry(locale);
  // Use the graph's actual transform for preview culling and the shared
  // surface; a separately copied viewport can lag during touch gestures.
  const incoming = useManifest(), stage = useRef(null), camera = useReactFlow(), viewport = useViewport();
  const [page, setPage] = useState("all"), [query, setQuery] = useState("");
  const [selectedId, select] = useState(null), [active, setActive] = useState(null), [resets, setResets] = useState({});
  const [lines, setLines] = useState("actions"), [request, setRequest] = useState(null);
  const [moving, setMoving] = useState(false), [area, setArea] = useState({ width: 800, height: 600 });
  const [journeyId, setJourneyId] = useState(""), [view, setView] = useState("overview"), [depth, setDepth] = useState(initialProject.initialDepth || "all");
  const [branches, setBranches] = useState(false), [autoStart, setAutoStart] = useState(false);
  const [presenting, setPresenting] = useState(false), demoSnapshot = useRef(null);
  const [retained, retain] = useState([]), [notice, setNotice] = useState(""), [menu, setMenu] = useState(false), [drawer, setDrawer] = useState(false);
  const [previewErrors, setPreviewErrors] = useState({});
  const [edgePositions, setEdgePositions] = useState(() => new Map());
  const onLabelLayout = useCallback((id, pos) => {
    setEdgePositions(old => {
      const prev = old.get(id);
      if (prev?.x === pos.x && prev?.y === pos.y) return old;
      const next = new Map(old);
      next.set(id, pos);
      return next;
    });
  }, []);
  const [sharedReady, setSharedReady] = useState(() => new Set());
  const onSharedReady = useCallback((id, ready) => setSharedReady(current => {
    if (current.has(id) === ready) return current;
    const next = new Set(current);
    if (ready) next.add(id); else next.delete(id);
    return next;
  }), []);
  const [picking, setPicking] = useState(null), [reference, setReference] = useState(null);
  const { project, manifest: baseManifest, paused, apply, activity } = usePreviewUpdates(incoming, moving, picking);
  const { catalog, pages } = project;
  const descriptors = useMemo(() => normalizeGlobalsConfig(project), [project]);
  const defaults = useMemo(() => resolveInitialGlobals(project), [project]);
  const [globalValues, setGlobalValues] = useState(() => {
    try { return resolveInitialGlobals(initialProject, localStorage); } catch { return resolveInitialGlobals(initialProject); }
  });
  const globals = useMemo(() => normalizeGlobals(project, globalValues, descriptors), [project, globalValues, descriptors]);
  const globalKey = globalsKey(globals);
  const isDefault = globalKey === globalsKey(defaults);
  const variant = isDefault ? undefined : baseManifest.variants?.[globalKey];
  const manifest = useMemo(() => variant ? { ...baseManifest, screens: { ...baseManifest.screens, ...variant.screens } } : baseManifest, [baseManifest, variant]);
  const scopedCatalog = useMemo(() => catalogForGlobals(catalog, globals), [catalog, globals]);
  const screenGlobals = useMemo(() => Object.fromEntries(catalog.map(screen => [screen.id, effectiveScreenGlobals(screen, globals, project, defaults)])), [catalog, globals, project, defaults]);
  const changeGlobal = (id, value) => {
    const next = { ...globals, [id]: value };
    setGlobalValues(next);
    try { localStorage.setItem(globalsStorageKey(project), JSON.stringify(next)); } catch { /* Storage is optional. */ }
  };
  const [selectedViewports, setSelectedViewports] = useState(null);
  const buckets = useMemo(() => catalogViewports(scopedCatalog, project), [scopedCatalog, project]);
  const viewportFilter = { buckets, selected: selectedViewports, onChange: next => { setSelectedViewports(next); fit(); } };
  const stateProject = useMemo(() => {
    const visibleIds = new Set(scopedCatalog.map(screen => screen.id));
    const representatives = new Map(scopedCatalog.filter(screen => !screen.lockGlobals).map(screen => [screen.variantOf || screen.id, screen.id]));
    return new Map(catalog.map(screen => [screen.id, visibleIds.has(screen.id) ? screen.id : representatives.get(screen.variantOf || screen.id)]));
  }, [catalog, scopedCatalog]);
  useEffect(() => {
    if (journeyId || !selectedId || !stateProject.has(selectedId)) return;
    const matching = stateProject.get(selectedId) || null;
    if (matching === selectedId) return;
    select(matching);
    setActive(current => current === selectedId ? matching : current);
  }, [journeyId, selectedId, stateProject]);
  const flows = useMemo(() => graphFlows(project).map((flow, index) => ({ ...flow, id: `flow-${index}`, from: stateProject.get(flow.from), to: stateProject.get(flow.to) })).filter(flow => flow.from && flow.to && flow.from !== flow.to), [project, stateProject]);
  const coverage = useMemo(() => caseCoverage(project), [project]);
  const [savedCamera] = useState(() => readCamera(initialProject.title));
  const initialFitDone = useRef(!!savedCamera), userMoved = useRef(!!savedCamera?.userMoved);
  const cameraSave = useRef(), manualMove = useRef(false), lastTitle = useRef(project.title);
  const [nativeState, setNativeState] = useState(null);
  const receiveNativeState = useCallback((atlas, status) => setNativeState({ atlas, status }), []);
  const nativeIds = useMemo(() => new Set(manifest.nativeOverview?.cases.map(c => c.id) || []), [manifest.nativeOverview]);
  const nativePreview = nativeState?.atlas === manifest.nativeOverview && nativeState?.status === "ready";
  const nativePending = !!manifest.nativeOverview && (nativeState?.atlas !== manifest.nativeOverview || nativeState?.status === "loading");
  const nativeDetail = !!manifest.nativeOverview && viewport.zoom * 390 >= 120;
  const preferences = usePanelPreferences(`app-canvas:panels:${location.pathname}:${project.title}`);
  const limit = navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches ? 4 : 8;
  const cameraRun = useRef(0), previousNodes = useRef(new Map());
  const definition = project.journeys.find(j => j.id === journeyId);
  const plan = useMemo(() => journeyPlan(project, journeyId), [project, journeyId]);
  const journeyScreens = useMemo(() => definition && !branches ? [...new Set([definition.entry, ...definition.steps.map(s => s.screen)])] : null, [definition, branches]);
  const bridge = useBridge(() => { setPicking(null); if (presenting) exitDemo(); else { setActive(null); player.stop(); } }, (id, element) => {
    if (id !== picking || id !== active || id !== selectedId) return;
    setReference({ screenId: id, element }); setPicking(null); setActive(null);
  }, activity);
  useEffect(() => {
    if (!picking) return;
    // A point refers to the rendered position the user can see. Do not arm a
    // moving preview, and cancel if navigation or camera movement invalidates it.
    if (moving || request || active !== picking || !bridge.states[picking]?.ready) {
      setPicking(null); setActive(null); return;
    }
    bridge.send(picking, { type: "pick", value: true });
    return () => bridge.send(picking, { type: "pick", value: false });
  }, [picking, active, moving, request, bridge.states[picking]?.ready, bridge.send, manifest.revision]);
  useEffect(() => { setReference(null); setPicking(null); }, [selectedId, manifest.revision]);
  const selected = catalog.find(s => s.id === selectedId);
  useEffect(() => {
    const ids = new Set(catalog.map(screen => screen.id));
    retain(old => old.every(id => ids.has(id)) ? old : old.filter(id => ids.has(id)));
    if (selectedId && !ids.has(selectedId)) { select(null); setActive(null); setRequest(null); }
  }, [catalog, selectedId]);
  const visible = useMemo(() => scopedScreens(journeyId ? catalog : scopedCatalog, { page: journeyId ? "all" : page, query, depth: journeyId ? "all" : depth, selected: selectedId, journey: journeyScreens, viewports: selectedViewports, project }), [catalog, scopedCatalog, page, query, depth, selectedId, journeyId, journeyScreens, selectedViewports, project]);
  const navigate = useCallback((id, interact = false) => {
    if (project.reviewOnly) interact = false;
    const target = catalog.find(s => s.id === id); if (!target) return;
    if (interact && !retained.includes(id)) {
      if (retained.length >= limit - 1) { setNotice(t("Preview capacity reached. Release a retained preview in Panels before opening another.")); setMenu(true); interact = false; }
      else { retain(old => old.includes(id) ? old : [...old, id]); setNotice(""); }
    }
    setPicking(null); select(id); setActive(interact ? id : null); setDrawer(false);
    const { id: bucket } = classifyViewport(target, project);
    setSelectedViewports(old => old && !old.has(bucket) ? new Set([...old, bucket]) : old);
    if (target.pageId !== page) setPage(target.pageId);
    if (query && !`${target.id} ${target.title} ${target.feature}`.toLowerCase().includes(query.toLowerCase())) setQuery("");
    if (journeyScreens && !journeyScreens.includes(id)) setJourneyId("");
    setRequest({ id, nonce: performance.now() });
  }, [project, catalog, page, query, journeyScreens, retained, limit, t]);
  const player = useJourney({ definitions: plan, bridge, navigate });
  const browse = () => { setPicking(null); setActive(null); player.stop(); };
  const goTo = (id, interact = false) => { analytics.track(interact ? "interaction_started" : "screen_selected"); player.stop(); navigate(id, interact); };
  const interact = (id = selectedId || visible[0]?.id || scopedCatalog[0]?.id || catalog[0].id) => goTo(id, true);
  useEffect(() => { if (autoStart && plan.length) { player.start(false, { presentation: autoStart === "demo" }); setAutoStart(false); } }, [autoStart, plan]);
  const chooseJourney = (id, autoplay = false, demo = false) => { player.stop(); select(null); setActive(null); setPage("all"); setQuery(""); setJourneyId(id); setBranches(id.startsWith("__")); setAutoStart(autoplay ? demo ? "demo" : "journey" : false); };
  const startDemo = () => {
    demoSnapshot.current = { page, query, selectedId, active, journeyId, branches, viewport: camera.getViewport() };
    setPresenting(true); setMenu(false); setDrawer(false);
    const pageScope = `__page__:${page}`;
    chooseJourney(plan.length ? journeyId : page !== "all" && journeyPlan(project, pageScope).length ? pageScope : "__all__", true, true);
  };
  const exitDemo = () => {
    player.stop(); setAutoStart(false); setPresenting(false);
    const saved = demoSnapshot.current;
    if (saved) { demoSnapshot.current = null; setRequest({ viewport: saved.viewport, nonce: performance.now() }); setPage(saved.page); setQuery(saved.query); select(saved.selectedId); setActive(saved.active); setJourneyId(saved.journeyId); setBranches(saved.branches); }
  };
  const outgoing = useMemo(() => {
    const byId = new Map();
    for (const flow of flows) {
      if (!byId.has(flow.from)) byId.set(flow.from, []);
      byId.get(flow.from).push(flow);
    }
    return byId;
  }, [flows]);
  const siblingOrder = useRef(new Set());
  const nodes = useMemo(() => {
    const groups = pages.map((p, i) => ({ ...p, color: project.groups[i % project.groups.length].color }));
    const grouped = visible.map(s => ({ ...s, group: s.pageId }));
    const layout = layoutScreens(grouped, manifest, groups, { mode: view === "machine" ? "machine" : "overview", flows, focusedId: selectedId, nativeOverview: !!manifest.nativeOverview, area });
    const ids = new Set(visible.map(s => s.id));
    const placed = layout.map(node => {
      if (node.type !== "screen") return node;
      const native = !project.reviewOnly && (node.id === selectedId || node.id === active || node.id === player.state?.screen || journeyScreens?.includes(node.id));
      if (journeyScreens?.includes(node.id)) node = { ...node, position: { x: journeyScreens.indexOf(node.id) * 670, y: 90 } };
      if (native) {
        const height = node.data.screen.viewport?.height || 844, width = node.data.viewport.width;
        node = { ...node, initialWidth: 390, initialHeight: height * 390 / width + 48, data: { ...node.data, compact: false, width: 390, viewport: { width, height }, height: height * 390 / width }, style: { width: 390, height: height * 390 / width + 48 } };
      }
      const prior = previousNodes.current.get(node.id)?.data;
      const fallbackShared = !node.data.sharedUrl && !node.data.domUrl && (prior?.sharedUrl || prior?.fallbackShared);
      node = { ...node, data: { ...node.data, fallbackShared, visible: true, nativePreview: nativePreview && nativeIds.has(node.id) && !node.data.error, nativePending: nativePending && nativeIds.has(node.id), nativeDetail, outgoing: outgoing.get(node.id) } };
      previousNodes.current.set(node.id, node); return node;
    });
    for (const s of catalog) if (!ids.has(s.id)) {
      const prior = previousNodes.current.get(s.id) || layoutScreens([s], manifest, project.groups, { mode: "machine" })[0];
      placed.push({ ...prior, data: { ...prior.data, visible: false }, style: { ...prior.style, visibility: "hidden", pointerEvents: "none" } });
    }
    // Moving an iframe's ancestor in the DOM reloads its browsing context even
    // with a stable React key. Keep screen siblings in catalog order on filters.
    const byId = new Map(placed.map(n => [n.id, n]));
    for (const id of siblingOrder.current) if (!byId.has(id)) { siblingOrder.current.delete(id); previousNodes.current.delete(id); }
    for (const screen of catalog) siblingOrder.current.add(screen.id);
    return [...placed.filter(n => n.type !== "screen"), ...[...siblingOrder.current].map(id => byId.get(id))];
  }, [visible, manifest, view, selectedId, active, player.state?.screen, journeyScreens, area, nativePreview, nativePending, nativeIds, nativeDetail, project, catalog, pages, flows, outgoing]);
  const previews = useMemo(() => visiblePreviews(nodes, viewport, area), [nodes, viewport, area]);
  const mounted = useMemo(() => {
    if (project.reviewOnly) return new Set();
    const ids = previewPool({ nodes, viewport, area, selected: selectedId, active, retained, limit, playing: !!player.state });
    // Legacy manifests and drawing surfaces that cannot be represented by
    // HTML/CSS retain their actual app, never a blank or fabricated thumbnail.
    if (!player.state) for (const node of nodes) if (ids.size < limit && previews.has(node.id) && node.data.url && !node.data.domUrl && !node.data.nativePending && (!node.data.nativePreview || node.data.nativeDetail)) ids.add(node.id);
    return ids;
  }, [nodes, previews, viewport, area, selectedId, active, retained, limit, !!player.state, project.reviewOnly]);
  const cardNodes = useMemo(() => renderedNodes(nodes, previews, mounted), [nodes, previews, mounted]);
  const sources = useFrameSources({ nodes, mounted, states: bridge.states, resets, revision: manifest.revision, active, selected: selectedId, previews });
  const liveReady = useMemo(() => new Set([...mounted].filter(id => sources[id] && bridge.states[id]?.ready && !bridge.states[id].error && bridge.states[id].epoch === sources[id].epoch)), [mounted, sources, bridge.states]);
  const visibleKey = useMemo(() => JSON.stringify([...previews]), [previews]);
  const filteredKey = useMemo(() => JSON.stringify(visible.map(screen => screen.id)), [visible]);
  const post = (path, body, signal) => fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal }).catch(() => {});
  useEffect(() => {
    if (project.static) return;
    const controller = new AbortController();
    const timer = setTimeout(() => void post("./priority", { visibleIds: JSON.parse(visibleKey), filteredIds: JSON.parse(filteredKey), activeId: active, focusedId: selectedId, globals: Object.fromEntries(JSON.parse(globalKey)) }, controller.signal), active || selectedId ? 0 : 70);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [project.static, active, selectedId, visibleKey, filteredKey, globalKey]);
  useEffect(() => {
    if (project.static || isDefault || !incoming.manifest.revision) return;
    const controller = new AbortController();
    void post("./globals", { globals: Object.fromEntries(JSON.parse(globalKey)) }, controller.signal);
    return () => controller.abort();
  }, [isDefault, globalKey, project.static, incoming.manifest.revision]);
  const fit = useCallback(() => setRequest({ id: null, nonce: performance.now() }), []);
  useEffect(() => {
    if (initialFitDone.current || !visible.length || manifest.status === "building" || nativePending) return;
    initialFitDone.current = true;
    if (!userMoved.current) fit();
  }, [visible.length, manifest.status, nativePending, fit]);
  const resizeContext = useRef({});
  resizeContext.current = { selectedId, presenting };
  useEffect(() => {
    let last;
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      if (last?.width === width && last?.height === height) return;
      setArea({ width, height });
      const { presenting, selectedId } = resizeContext.current;
      if (last && initialFitDone.current && !userMoved.current && !presenting) setRequest({ id: selectedId, nonce: performance.now() });
      last = { width, height };
    });
    if (stage.current) observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (!request || !camera.viewportInitialized || !stage.current || !nodes.length) return;
    const node = request.id && nodes.find(n => n.id === request.id);
    if (request.id && !node) return;
    const visibleNodes = nodes.filter(n => n.type === "screen" && n.data.visible);
    if (!node && !visibleNodes.length) { setRequest(null); return; }
    const bounds = node && presenting ? { x: node.position.x, y: node.position.y - 42, width: 390, height: node.data.height + 60 } : node ? screenBounds(node) : overviewBounds(visibleNodes);
    const position = request.viewport || cameraFor(bounds, stage.current.getBoundingClientRect(), { padding: node ? 40 : 35, maxZoom: node ? 4 : 1, minZoom: manifest.nativeOverview ? .001 : .015 });
    const currentCamera = ++cameraRun.current; setMoving(true);
    camera.setViewport(position, { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 240 }).finally(() => { if (cameraRun.current === currentCamera) setMoving(false); });
    setRequest(null);
  }, [request, nodes, camera]);
  const lastScope = useRef({ journeyId, view, depth, branches });
  useEffect(() => {
    const last = lastScope.current;
    lastScope.current = { journeyId, view, depth, branches };
    if (last.journeyId !== journeyId || last.view !== view || last.depth !== depth || last.branches !== branches) {
      if (!request) fit();
    }
  }, [journeyId, view, depth, branches, fit]);
  useEffect(() => () => clearTimeout(cameraSave.current), []);
  useEffect(() => {
    if (lastTitle.current === project.title) return;
    lastTitle.current = project.title;
    saveCamera(project.title, camera.getViewport(), userMoved.current);
  }, [project.title, camera]);
  const moveStart = event => {
    if (event) { userMoved.current = true; manualMove.current = true; activity(); }
    setMoving(true);
    if (picking) { setPicking(null); setActive(null); }
  };
  const moveEnd = (event, position) => {
    setMoving(false);
    if (manualMove.current || event) { userMoved.current = true; manualMove.current = false; activity(); }
    if (!presenting) {
      clearTimeout(cameraSave.current);
      cameraSave.current = setTimeout(() => saveCamera(project.title, position, userMoved.current), 100);
    }
  };
  const selectPage = id => { browse(); setJourneyId(""); setPage(id); setQuery(""); select(null); setDrawer(false); fit(); };
  const search = value => { browse(); setJourneyId(""); setPage("all"); setQuery(value); select(null); fit(); };
  const changeView = next => { setView(next);  if (next === "machine") setBranches(true); };
  const release = id => {
    if (!confirm(t("Release this synthetic preview? Unsaved input and changes will be cleared."))) return;
    retain(old => old.filter(x => x !== id)); setResets(old => ({ ...old, [id]: (old[id] || 0) + 1 })); if (active === id) setActive(null); setNotice("");
  };
  useEffect(() => {
    const key = event => {
      if (event.key === "Escape") { setPicking(null); if (presenting) exitDemo(); else { setActive(null); player.stop(); } setMenu(false); setDrawer(false); return; }
      if (presenting) return;
      if (/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
      if (event.key === "1") { event.preventDefault(); fit(); }
      if (event.key === "2" && selectedId) { event.preventDefault(); navigate(selectedId, !!active); }
    };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [fit, navigate, selectedId, active, presenting]);
  const trackedStart = useRef(null), trackedPlayback = useRef(null);
  useEffect(() => {
    const playbackId = player.state?.playbackId;
    if (!analytics.config?.enabled || analytics.config.pending || !playbackId || trackedStart.current === playbackId) return;
    trackedStart.current = playbackId;
    analytics.track("flow_started");
  }, [player.state?.playbackId, analytics.config?.enabled, analytics.config?.pending]);
  useEffect(() => {
    const status = player.state?.status;
    if (!analytics.config?.enabled || analytics.config.pending || !["complete", "error"].includes(status)) return;
    const outcome = `${player.state.playbackId}:${status}`;
    if (trackedPlayback.current === outcome) return;
    trackedPlayback.current = outcome;
    analytics.track(status === "complete" ? "flow_completed" : "flow_failed", status === "error" ? { error_code: "journey_failed" } : {});
  }, [player.state?.status, player.state?.playbackId, analytics.config?.enabled, analytics.config?.pending]);
  const shown = useMemo(() => new Set(visible.map(s => s.id)), [visible]);
  const journeyFlows = useMemo(() => !branches && definition?.steps.map((step, i) => {
    const from = i ? definition.steps[i - 1].screen : definition.entry;
    const to = step.screen;
    return flows.find(flow => flow.from === from && flow.to === to) || { from, to, label: step.title, id: `step-${i}` };
  }).filter(edge => edge.from !== edge.to), [branches, definition, flows]);
  const displayedFlows = journeyFlows || flows;
  const byScreen = useMemo(() => new Map(catalog.map(screen => [screen.id, screen])), [catalog]);
  const edges = useMemo(() => lines === "none" ? [] : displayedFlows.flatMap(f => {
    if (!shown.has(f.from) || !shown.has(f.to)) return [];
    const related = f.from === selectedId || f.to === selectedId;
    const dashed = ["condition", "reference"].includes(f.kind);
    if (!(journeyId || lines === "all" || related || lines === "actions" && !dashed)) return [];
    const target = byScreen.get(f.to);
    const surface = target?.surface || manifest.screens[f.to]?.surface;
    const color = f.kind === "recovery" ? "#277d50" : dashed ? "#7892ad" : surface && surface !== "screen" ? "#287b83" : "#0d99ff";
    const prefix = f.kind === "condition" ? t("Condition:") : f.kind === "reference" ? t("Reference:") : "";
    const sourceEdges = outgoing.get(f.from) || [];
    return [{
      id: f.id, source: f.from, target: f.to, sourceHandle: sourceEdges.includes(f) ? f.id : undefined,
      label: prefix + describeFlowEdge(f, { surface }, t, manifest.screens[f.from]), type: "flow",
      markerEnd: { type: MarkerType.ArrowClosed, color },
      animated: player.state?.trace.at(-1)?.from === f.from && player.state?.trace.at(-1)?.to === f.to,
      data: { color, dashed, related, offset: Math.max(0, sourceEdges.indexOf(f)) * 7, onLabelLayout },
    }];
  }), [lines, displayedFlows, shown, selectedId, journeyId, byScreen, manifest.screens, outgoing, player.state?.trace, t, onLabelLayout]);
  const linked = displayedFlows.filter(f => f.from === selectedId || f.to === selectedId);
  const rendered = Object.values(manifest.screens || {}).filter(s => !s.error).length;
  const status = manifest.status === "ready" && variant ? variant.status : manifest.status;
  const progress = variant?.status === "building" ? variant.progress : manifest.progress;
  const context = { bridge, selected: selectedId, active: picking && (moving || request || !bridge.states[picking]?.ready) ? null : active, sources, liveReady, sharedReady, screenGlobals, runId, previews, previewErrors };
  const journeyNode = player.state && nodes.find(node => node.id === player.state.screen);
  const entry = player.state && manifest.screens[player.state.definition.entry];
  const journeySource = useRef({});
  if (journeySource.current.key !== player.state?.key) journeySource.current = { key: player.state?.key, url: entry?.url };
  const entryUrl = journeySource.current.url || entry?.url;
  const inspector = preferences.panels.right;
  const toggleRight = () => preferences.toggle("right");
  return <PreviewContext.Provider value={context}>
    <div className={`review-workspace ${presenting ? "is-presenting" : ""} ${inspector ? "has-inspector" : ""} ${preferences.panels.left ? "has-navigation" : ""} ${preferences.panels.top ? "has-top" : ""} ${drawer ? "drawer-open" : ""}`} data-view={view} data-mode={active ? "interact" : "browse"} data-preview-limit={limit} data-live-count={mounted.size + (player.state ? 1 : 0)} data-camera-ready={!moving && !request} data-live-ready={manifest.status === "ready" && liveReady.size === mounted.size}>
      <header className={preferences.panels.top ? "workspace-bar" : "workspace-floating"}>
        <WorkspaceDock reviewOnly={project.reviewOnly} preferences={preferences} menu={menu} setMenu={setMenu} drawer={drawer} setDrawer={setDrawer} active={active} browse={browse} interact={() => interact()} retained={retained} release={release} catalog={catalog} notice={notice} limit={limit} view={view} setView={changeView} fit={fit} rightOpen={inspector} toggleRight={toggleRight} startDemo={startDemo} demoReady={manifest.status === "ready" && !!project.journeys.length} hasJourneys={!!project.journeys.length}
          globalControls={{ descriptors, values: globals, onChange: changeGlobal }} viewportFilter={!preferences.panels.left ? viewportFilter : undefined} paused={paused} apply={apply}
          analytics={analytics} brand={<div className="workspace-identity"><a className="workspace-brand" href="./">{project.title}</a><span className={`sync-status ${status === "ready" ? "ready" : ""}`}><i />{status === "ready" ? t("{0} screens · {1}", rendered, project.reviewOnly ? t("Review snapshot") : project.static ? t("Demo build") : t("Synced")) : status === "error" ? t("Load failed") : rendered && (baseManifest.revision > 1 || variant?.status === "building") ? t("Updating {0} / {1}", progress?.done ?? 0, progress?.total ?? catalog.length) : t("Loading {0} / {1}", progress?.done ?? rendered, progress?.total ?? catalog.length)}</span></div>} />
      </header>
      {preferences.panels.left && <><button className="drawer-backdrop" aria-label={t("Close navigation")} onClick={() => setDrawer(false)} /><PageNavigator pages={pages} catalog={scopedCatalog} page={page} query={query} selectPage={selectPage} selectedId={selectedId} goTo={goTo} lines={lines} setLines={setLines} links={project.links} close={() => { setDrawer(false); preferences.toggle("left"); }}>
        <ScopeToolbar pages={pages} page={page} setPage={selectPage} query={query} search={search} depth={depth} setDepth={setDepth} shown={visible.length} total={scopedCatalog.length} viewportFilter={viewportFilter} />
      </PageNavigator></>}
      <main className="canvas-area">
        <div className="flow-stage" ref={stage}>
          <ReactFlow onPointerDownCapture={event => {
            if (event.target.closest?.(".react-flow__controls,.react-flow__minimap")) userMoved.current = true;
          }} ariaLabelConfig={{ "controls.ariaLabel": t("Panels"), "controls.zoomIn.ariaLabel": t("Zoom in"), "controls.zoomOut.ariaLabel": t("Zoom out"), "minimap.ariaLabel": t("Minimap") }} defaultViewport={savedCamera || initialViewport} nodes={cardNodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
            onNodeClick={(_, node) => { if (node.type === "screen") goTo(node.id); }}
            onEdgeClick={(_, edge) => goTo(edge.target, !!active)}
            onPaneClick={() => { browse(); select(null); }}
            onMoveStart={moveStart} onMoveEnd={moveEnd}
            minZoom={manifest.nativeOverview ? .001 : .015} maxZoom={5} nodesConnectable={false} nodesDraggable={false} deleteKeyCode={null} nodeClickDistance={8} paneClickDistance={8}
            panOnScroll panOnDrag zoomOnPinch selectionKeyCode="Shift" zoomOnDoubleClick={false} autoPanOnNodeFocus={false} onlyRenderVisibleElements={false}>
            <Background gap={24} size={1} color="#c9cdd3" /><Controls showInteractive={false} showFitView={false} /><MiniMap pannable zoomable nodeColor={minimapColor} nodeStrokeWidth={0} />
            <OverviewPlane nodes={nodes} viewport={viewport} area={area} previews={previews} mounted={liveReady} liveScreen={player.state?.screen} focused={selectedId} globals={screenGlobals} onReady={onSharedReady} onError={setPreviewErrors} />
            <NativeOverviewPlane atlas={manifest.nativeOverview} error={manifest.nativeOverviewError} nodes={nodes} viewport={viewport} area={area} mounted={liveReady} liveScreen={player.state?.screen} onReady={receiveNativeState} />
            {journeyNode && entryUrl && <ViewportPortal><div className="journey-live nodrag nopan nowheel" style={{ left: journeyNode.position.x, top: journeyNode.position.y, width: 390, height: journeyNode.data.height }}>
              <LiveFrame key={player.state.key} id="journey" title={t("Flow playback · real UI")} url={entryUrl} viewport={journeyNode.data.viewport} epoch={player.state.key} runId={runId} interactive bridge={bridge} presentation={presenting} globals={screenGlobals[player.state.definition.entry]} />
            </div></ViewportPortal>}
          </ReactFlow>
          {!moving && <FlowEdgeLabels edges={edges} positions={edgePositions} viewport={viewport} area={area} />}
          <TriggerPins nodes={nodes} previews={previews} edges={edges} viewport={viewport} />
          <div className="canvas-hint">{player.state ? t("Playing · camera follows flow") : active ? t("Interact · choose Browse to lock controls") : project.reviewOnly ? t("Browse") : t("Browse · pan and pinch to zoom; select a screen, then Interact")}</div><div className="zoom-label">{Math.round(viewport.zoom * 100)}%</div>
          {presenting && <div className="demo-shield" aria-hidden="true" />}
        </div>
        {presenting && <DemoPlayer player={player} definitions={plan} title={project.title} catalog={catalog} pages={pages} journeys={project.journeys} selected={journeyId} onSelect={id => chooseJourney(id, true, true)} onReplay={() => player.start(false, { presentation: true })} onExit={exitDemo} />}
      </main>
      {inspector && <aside className="details-panel" aria-label={t("Flows and details")}><div className="details-heading">{t("Flows and details")}<button className="close" aria-label={t("Collapse details")} onClick={toggleRight}>›</button></div>
        {!project.reviewOnly && <JourneyPanel definitions={project.journeys} selected={journeyId} onSelect={chooseJourney} player={player} branches={branches} onBranches={setBranches} coverage={coverage} scope={journeyId ? "all" : page} catalog={catalog} pages={pages} />}
        {selected ? <Inspector reviewOnly={project.reviewOnly} selected={selected} page={pages.find(p => p.id === selected.pageId)} player={player} active={active} journeys={project.journeys} chooseJourney={chooseJourney} interact={interact} browse={browse} navigate={navigate} reset={() => player.state ? player.start() : setResets(old => ({ ...old, [selected.id]: (old[selected.id] || 0) + 1 }))} linked={linked} catalog={catalog} measurements={manifest.screens} goTo={goTo} close={() => { browse(); select(null); }} retained={retained.includes(selected.id)} release={release} reference={{ project: project.title, element: reference?.screenId === selected.id ? reference.element : null, analytics, picking: picking === selected.id, canPick: !project.reviewOnly && !moving && !request && bridge.states[selected.id]?.ready === true && !!manifest.screens[selected.id]?.url && manifest.status === "ready", onPick: !project.reviewOnly ? () => { if (picking === selected.id) browse(); else if (!moving && !request && bridge.states[selected.id]?.ready) { player.stop(); setPicking(selected.id); setActive(selected.id); } } : null }} /> : <p className="selection-hint">{project.reviewOnly ? t("Zoom or select to see the full screen") : t("Select a screen to zoom, or choose a flow to play.")}{!project.reviewOnly && <><br />{t("Browse pans the canvas; Interact uses the screen.")}</>}</p>}
      </aside>}
    </div>
  </PreviewContext.Provider>;
}
createRoot(document.getElementById("root")).render(<ReactFlowProvider><I18nProvider>{initialProject.kind === "web-import" ? <ImportCanvas project={initialProject} /> : <Canvas />}</I18nProvider></ReactFlowProvider>);
