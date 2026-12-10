import { useEffect, useRef, useState } from "react";
import { pageModel } from "../lib/pages.mjs";

const assetVersion = new URL(import.meta.url).searchParams.get("v");
const resource = name => {
  const url = new URL(`../${name}`, import.meta.url);
  if (assetVersion) url.searchParams.set("v", assetVersion);
  return url;
};
async function load(name, signal, expectedHash) {
  const response = await fetch(resource(name), { cache: "no-store", signal });
  if (!response.ok) throw Error(`Could not load ${name}`);
  const hash = response.headers.get("X-Canvas-Project-Hash");
  if (expectedHash && hash && hash !== expectedHash) return null;
  return response.json();
}

const normalize = source => ({ ...source, ...pageModel(source) });
export const project = normalize(await load("project.json"));
const initial = { project, manifest: { revision: 0, status: "building", screens: {} } };

export function useManifest() {
  const [state, setState] = useState(initial);
  const loaded = useRef({ runtime: assetVersion, hash: null, project });
  useEffect(() => {
    const controller = new AbortController();
    let latest, pending;
    const failure = error => {
      if (!controller.signal.aborted) setState(old => ({ ...old, manifest: { ...old.manifest, status: "error", error: error.message } }));
    };
    const update = async next => {
      if (controller.signal.aborted) return;
      latest = next;
      const current = loaded.current;
      if (!project.static && current.runtime && next.runtimeHash && current.runtime !== next.runtimeHash) {
        location.reload(); return;
      }
      current.runtime ||= next.runtimeHash;
      if (next.projectHash && current.hash !== next.projectHash) {
        if (pending?.hash !== next.projectHash) {
          const request = load("project.json", controller.signal, next.projectHash).then(value => value && normalize(value));
          pending = { hash: next.projectHash, request };
        }
        try {
          const updated = await pending.request;
          if (latest !== next || controller.signal.aborted) return;
          if (!updated) { pending = undefined; return; }
          current.project = updated;
          current.hash = next.projectHash;
        } catch (error) {
          if (latest === next) { pending = undefined; failure(error); }
          return;
        }
      }
      setState({ manifest: next, project: current.project });
    };
    if (project.static) {
      load("manifest.json", controller.signal).then(update, failure);
      return () => controller.abort();
    }
    const events = new EventSource(resource("events"));
    events.onmessage = event => void update(JSON.parse(event.data));
    return () => { controller.abort(); events.close(); };
  }, []);
  return state;
}
