const key = title => `app-canvas:camera:${location.pathname}:${title}`;

export function readCamera(title) {
  try {
    const value = JSON.parse(sessionStorage.getItem(key(title)));
    if ([value?.x, value?.y, value?.zoom].every(Number.isFinite) && value.zoom > 0) return value;
  } catch { /* A blocked store leaves the default fit available. */ }
  return null;
}

export function saveCamera(title, viewport, userMoved) {
  try { sessionStorage.setItem(key(title), JSON.stringify({ ...viewport, userMoved })); } catch { /* Storage is optional. */ }
}
