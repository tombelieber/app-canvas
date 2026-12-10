import { useCallback, useEffect, useRef, useState } from "react";

const IDLE_MS = 1200;

export function usePreviewUpdates(incoming, moving, picking) {
  const [applied, setApplied] = useState(incoming);
  const [paused, setPaused] = useState(false);
  const lastActivity = useRef(0), scheduled = useRef();
  const latest = useRef({});
  latest.current = { applied, incoming, moving, picking };
  const apply = useCallback(() => {
    clearTimeout(scheduled.current);
    lastActivity.current = 0;
    setApplied(latest.current.incoming);
    setPaused(false);
  }, []);
  const reconcile = useCallback(function reconcile() {
    clearTimeout(scheduled.current);
    const { applied, incoming, moving, picking } = latest.current;
    if (applied === incoming) return;
    const wait = Math.max(0, lastActivity.current + IDLE_MS - Date.now());
    if (Object.keys(applied.manifest.screens).length && (moving || picking || wait)) {
      setPaused(true);
      if (!moving && !picking) scheduled.current = setTimeout(reconcile, wait);
    } else {
      setApplied(incoming);
      setPaused(false);
    }
  }, []);
  const activity = useCallback(() => {
    lastActivity.current = Date.now();
    reconcile();
  }, [reconcile]);
  useEffect(() => {
    reconcile();
    return () => clearTimeout(scheduled.current);
  }, [incoming, moving, picking, reconcile]);
  return { ...applied, paused, apply, activity };
}
