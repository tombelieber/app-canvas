# Agent Canvas

## 0.17.0

- Add Storybook-style global toolbar controls for Theme (`Light` / `Dark`), App Language (independent of the viewer chrome locale), and custom project globals with on-demand variant measurement and live bridge updates.
- Add multi-select screen size checkboxes (`All`, `Phone`, `iPad`, `Desktop`, with quick `Only` focus) to inspect one viewport, compare two side-by-side, or view all, while automatically revealing destination viewports when following flow links.
- Add Figma-style explicit trigger/action flow paths with auto-detected `Modal` / `Sheet` surface badges, button-aligned trigger hotspot pins, clickable elevated trigger pills, default `Action flows` filtering, and grouped `Triggers` / `Triggered by` inspector links.
- Preserve camera pan and zoom across file and config hot reloads, persist camera state in `sessionStorage`, and hot-update `/project.json` in place without resetting drafts or viewport.
- Replace full-canvas blanking reloads with non-blocking incremental measurement prioritized by active, focused, and visible screens, atomic shadow-DOM swaps, bounded concurrent live iframe reloads, and idle/manual `Apply` deferral during active interaction.

## 0.16.2

- Show how many screens are on the canvas when page, search or expansion
  filters narrow the full catalog.
- Keep the packaged Playwright version aligned with the release browser checks.

## 0.16.1

- Align the official English demo, screen catalog, checked flows and embedded
  app UI. Keep the complete Traditional Chinese example on its own demo route.
- Match active landing and README screenshots to their actual demo language.
  Hide screenshots for locales without a matching example and state the demo
  language explicitly; preserve historical review and device evidence.
- Default the public demo command to English and provide an explicit
  `demo --locale zh-TW` option for the Traditional Chinese example.

## 0.16.0

- Launch Agent Canvas as a free MIT visual workspace for reviewing and refining real apps built with coding agents.
- Add source-screen and selected-element references with editable change requests and an explicit copy-to-agent handoff. Clipboard failure retains a manual-copy fallback.
- Publish a responsive product site with localized guides, a live synthetic demo, canonical search metadata and accessible agent documentation.
- Add the `agent-canvas` command and canonical skill, preserving `app-canvas`, existing project storage and safe managed skill upgrades.
- Retain anonymous measurement history across the rebrand, add safe reference and acquisition events, and honor analytics opt-out.

## 0.15.0

- Export approved source-rendered DOM and saved URL captures as portable,
  review-only static sites with the shared viewer, search, zoom and reference
  navigation. Preserve saved studies and capture limitations without shipping
  editing, Save, application code, local APIs or event feeds.
- Document provider-neutral self-hosting and an agent workflow that keeps
  application fixtures and private deployment configuration in consumer repos.
- Keep CLI help complete when piped so agents can detect supported commands.

## 0.14.1

- Keep URL projects in an independent private library by default, checkpoint
  capture/assets/links/Save outside disposable checkouts, and provide project
  discovery, recovery and portable backups. Preserve explicit repository paths
  and existing project files; require acknowledgement for disposable output.
- Recover interrupted writes without silently replacing a newer checkpoint,
  retain full documents/resources/undo/redo, and expire interrupted writer locks.

## 0.14.0

- Keep deployment environment independent from usage audience across CLI, viewer, demo and landing telemetry. Preserve legacy unknown values and explicit qualification traffic.

- Preserve Objective-C data-only source eligibility through resolved helpers and concrete callbacks, with fresh dependency evidence and the unchanged strict source review boundary.
- Persist self-declared Dogfood usage across CLI and local-viewer restarts without changing anonymous IDs, opt-out preferences or CI/DNT/GPC protections. Keep unmarked usage Unknown and reject client claims of verified external usage.
- Preserve all desktop URL import, editable landscape, offline reopen and complete source/UI population workflows from v0.13.0.

## 0.13.0

- Capture desktop URLs into editable App Canvas landscapes with local DOM/assets,
  text/style/geometry editing, history, atomic Save and fresh offline reopen.
- Support dedicated capture browsers and existing authorized agent browsers through
  a portable DOM reader, validated snapshots and the public `./import` API. Keep
  observed actions separate from reference links, pause authentication surfaces,
  and allow reviewed text-only capture for credential-adjacent overviews.
- Bound large imports to 512 screens, 1,024 observations and 512 MiB of resources;
  preserve actual desktop viewports, shared overview frames, retained edits and
  actionable revision-conflict recovery across capture updates.
- Add independent UI discovery, exact-input capture planning, resumable `populate`
  and `--ui-complete` original-runtime acceptance. Group large deliveries by
  page/feature, inspect native accessory lifetimes and proven resource imports,
  and retain the separate strict `--complete` source audit.
- Ship both workflows with the canonical skill and installer. Qualify all eight
  implemented React/Vite states, original interactions, native/GPU overview,
  Demo/Play, retained state and both desktop URL paths from fresh packages.

## 0.12.0

- Default the viewer to English and add all eleven launch languages, with persistent switching that keeps app drafts, previews, camera and playback alive.
- Add an optional hosted-workspace interest list using Cloudflare Workers and a dedicated D1 database, with explicit consent, deduplication, removal codes and one-year retention. Cloud itself is not launched.
- Add minimal default-on CLI/download and official-demo usage events through an allowlisted PostHog proxy; keep persistent opt-out, DNT/GPC, CI controls, self-host configuration and generic exports disabled by default. Never transmit app content, source, names, paths or waitlist email to analytics.
- Localize the product waitlist/privacy controls and qualify the viewer in Chromium and WebKit while preserving the existing native GPU and interaction gates.

## 0.11.0

- Add an explicit, checksummed GPU atlas overview for captured native UI. Keep Web/React source DOM, original selected/retained app instances, Demo/Play and clickable flow links. Fall back to the existing renderer on asset or GPU failure.
- Fit large native page groups to the available board and reuse unchanged graph nodes during camera movement. Keep the original Web layout and existing runtime budgets.
- Retain the last event-driven GPU frame so WebKit GTK displays it between camera changes; keep the backing surface bounded and preserve original-renderer fallback.
- Qualify the integrated viewer on 1,756 real native cases in Chromium and WebKit; include measured results, source-pixel checks and regression boundaries in the native overview benchmark report.

## 0.10.3

- Verify every addressable case in large catalogs while keeping rendered card contents bounded. The public verification path now supports catalogs larger than the overview rendering budget.

## 0.10.2

- Keep only the latest pending manifest for a slow event-stream client, avoiding unbounded server memory growth while measuring large catalogs.
- Keep Safari shared previews visible through canvas zoom gestures and preserve Demo action focus inside the app frame.

## 0.10.1

- Keep large catalogs responsive by bounding detailed card contents while preserving every case, connection, camera target and retained live app instance.
- Resolve Demo page selection with one catalog pass so opening controls remains responsive at 20,000 cases.

## 0.10.0

- Add **▶ Demo** for one-click audience presentations of existing journeys,
  including real app interactions, visible action cues, camera follow,
  captions/progress, speed, pause/resume, replay and exit/Esc. Keep the
  existing Browse/Interact and journey controls, with no config migration.
- Add whole-app, page and flow Demo playlists with video-style controls:
  0.5×–4× speed, active elapsed/approximate remaining time, a step timeline,
  state-preserving next step, previous/next Demo and explicit skip counts.
- Keep the shared preview surface and touch culling synchronized with the
  actual canvas camera during gestures and presentation transitions.

## 0.9.2

- Recognize parameterized Objective-C superclass initializers when reviewing the nil-construction outcome; actual UI construction and fallback branches still require evidence.
- Identify Android lint configuration by its filename, location and allowed XML tags. Keep native resource XML and unrelated files protected by the rendering-source gate.

## 0.9.1

- Bound passive source DOM loading and retention to 128 documents for large landscapes. Evict their DOM/font resources and cancel obsolete requests while keeping every case addressable.
- Preserve edited live app instances during navigation and keep fallback app renderers within the existing live-frame budget.
- Wait for an explicit true readiness signal before capturing passive source UI; a loading marker cannot become a successful snapshot.
- Keep recognized IDE XML, property-list data and platform backup/network policy in the source review queue without misclassifying their tags as application controls; native UI XML, UI-bearing bundle metadata and permission descriptions still require UI evidence.
- Follow native UI inheritance and implementation ownership so property-based renderers cannot be dismissed as non-UI support when a presentation-call spelling is absent.
- Retain review of canonical nil-initializer outcomes without inventing screens for an object that was never constructed; actual UI construction and error fallbacks still need cases.
- Add a 260-case browser regression and a 15,000-state selection/eviction check; retain the complete ordinary overview and Chromium/WebKit regression gates.

## 0.9.0

- Discover source files, regions, branches, native presentation sites and data records before choosing Canvas cases. Keep unresolved and changed source visible in the population worklist.
- Add `--complete`: require source review, connected cases and source-linked runtime assertions. Native evidence includes build and fixture identities plus checksummed captures. Registered-case verification alone cannot claim complete population.
- Ship the source walkthrough with the canonical skill and exercise the installed CLI completion gate during onboarding and Pages regression checks.
- Account for native legacy branches below a verified declared minimum SDK or deployment target. Keep unsupported build constraints pending and require explicit source review of every excluded outcome.

## 0.8.0

- Own the canonical skill, completion/native references, CLI and releases in
  this repository. The complete UI population contract is retained.
- Add an independent Claude marketplace: install `app-canvas@app-canvas` from
  `tombelieber/app-canvas`. CLI skill installation supports Codex and Claude
  without another marketplace or skill repository.
- Publish checksummed packages from version tags using this repository's
  release workflow. Document migration from the former Tomstack bundle;
  existing `app-canvas@tomstack` listings remain supported links to this source.

Earlier releases are recorded in [GitHub Releases](https://github.com/tombelieber/app-canvas/releases).
