export function applyGlobals(globals) {
  const html = document.documentElement;
  if (!html) return;
  if (typeof globals.theme === "string") {
    html.dataset.theme = globals.theme;
    html.style.colorScheme = ["light", "dark"].includes(globals.theme) ? globals.theme : "";
  }
  if (typeof globals.locale === "string") html.lang = globals.locale;
  window.__agentCanvasGlobals = globals;
  window.dispatchEvent(new CustomEvent("agent-canvas:globals", { detail: globals }));
}
