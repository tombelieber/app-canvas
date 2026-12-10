import { localOrigin } from "./protocol.mjs";
import { captureDocument, describeDocument } from "./dom-preview.mjs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
export async function measureScreen({ browser, project, scenario, preview, address, output, globals = {}, revision, variantKey, selectors = [], expectedOrigin, signal }) {
  const viewport = scenario.viewport || project.viewport || { width: 390, height: 844 };
  const url = preview.url(scenario, globals), origin = localOrigin(url), errors = [];
  if (expectedOrigin && origin !== expectedOrigin) throw Error("Global preview URLs must use the original preview origin");
  let locale;
  try { [locale] = Intl.getCanonicalLocales(globals.locale); } catch { /* Non-BCP47 labels still reach the app. */ }
  const colorScheme = ["light", "dark"].includes(globals.theme) ? globals.theme : undefined;
  signal?.throwIfAborted();
  const page = await browser.newPage({ viewport, colorScheme, locale, deviceScaleFactor: 1, timezoneId: project.timezone || "Asia/Hong_Kong", reducedMotion: "reduce", serviceWorkers: "block" });
  const cancel = () => { void page.close().catch(() => {}); };
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    signal?.throwIfAborted();
    await page.addInitScript(values => {
      window.__agentCanvasGlobals = values;
      // A dialog opened with show() and one declared open in markup both
      // acquire the open attribute. Record the native non-modal path.
      const dialog = window.HTMLDialogElement?.prototype;
      if (!dialog?.show) return;
      const show = dialog.show;
      const nonModal = new WeakSet();
      window.__agentCanvasNonModalDialogs = nonModal;
      dialog.show = function (...args) {
        const result = show.apply(this, args);
        nonModal.add(this);
        return result;
      };
    }, globals);
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => [address, origin].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort("blockedbyclient"));
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => document.documentElement.dataset.reviewReady === "true", null, { timeout: project.timeout || 20000 });
    const result = await page.evaluate(() => ({
      error: document.documentElement.dataset.reviewError,
      errors: window.__review?.errors || window.__appCanvas?.errors || [],
      unmocked: window.__appCanvas?.requests || [],
      height: document.documentElement.scrollHeight + Math.max(0, ...[...document.querySelectorAll("main,[role=main],[data-canvas-scroll]")].filter((el) => el.clientHeight > 0).map((el) => Math.max(0, el.scrollHeight - el.clientHeight))),
    }));
    if (result.error || errors.length || result.errors.length || result.unmocked.length)
      throw Error(result.error || [...errors, ...result.errors, ...result.unmocked.map((r) => `Unmocked ${r.method} ${r.path}`)].join("; "));
    const height = Math.max(viewport.height, Math.min(16000, result.height));
    const metadata = await describeDocument(page, { surface: scenario.surface, selectors, height });
    let domUrl, sharedUrl;
    const artifact = revision === undefined ? `dom-${scenario.id}` : `dom-${scenario.id}-r${revision}-${variantKey}`;
    if (output) {
      // Unsupported drawing surfaces or resources retain their original live
      // renderer. A failed optimization must not break an existing preview.
      let timer;
      const capture = await Promise.race([
        captureDocument({ page, allowedOrigins: [address, origin] }),
        new Promise(resolve => { timer = setTimeout(() => resolve(null), 8000); }),
      ]).catch(() => null).finally(() => clearTimeout(timer));
      if (capture) {
        await writeFile(join(output, `${artifact}.html`), capture.html); domUrl = `${address}/assets/${artifact}.html`;
        if (capture.shared) { await writeFile(join(output, `${artifact}.json`), JSON.stringify(capture.shared)); sharedUrl = `${address}/assets/${artifact}.json`; }
      }
    }
    await scenario.verify?.(page);
    return { width: viewport.width, height, url, domUrl, sharedUrl, ...metadata };
  } catch (error) {
    if (!signal?.aborted) console.error(`${scenario.id}: ${error.message}`);
    return { ...viewport, url, error: error.message };
  } finally { signal?.removeEventListener("abort", cancel); await page.close(); }
}
