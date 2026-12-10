<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/logo-light.svg">
    <img alt="Agent Canvas" src="./docs/assets/logo-dark.svg" width="420">
  </picture>
</p>

<h3 align="center">Build with agents. Shape it live.</h3>
<p align="center">See every real screen, state, and flow on one live canvas &mdash; point to UI and hand exact changes back to Claude Code or Codex.</p>

<p align="center">
  <a href="https://agent-canvas-app.pages.dev/demo/?lang=en"><strong>Live Demo</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="#give-this-to-your-coding-agent"><strong>Agent 1-Liner</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="#try-the-included-application"><strong>Quickstart</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="#import-a-website-desktop-v1"><strong>URL Import</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="#related-oss"><strong>Compare</strong></a>
</p>

<p align="center">
  <a href="https://github.com/tombelieber/app-canvas/stargazers"><img alt="GitHub Stars" src="https://img.shields.io/github/stars/tombelieber/app-canvas?style=flat-square&color=0F6B75&logo=github&logoColor=white&label=Stars"></a>
  <a href="./package.json"><img alt="CLI v0.17.0" src="https://img.shields.io/badge/CLI-v0.17.0-14B8A6?style=flat-square&logo=nodedotjs&logoColor=white"></a>
  <a href="./package.json"><img alt="Node 22+" src="https://img.shields.io/badge/Node.js-22%2B-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white"></a>
  <a href="https://agent-canvas-app.pages.dev/demo/?lang=en"><img alt="77 States, 44 Flows" src="https://img.shields.io/badge/Live%20Demo-77%20States%20%C2%B7%2044%20Flows-0F6B75?style=flat-square"></a>
  <a href="./LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-E3B341?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://agent-canvas-app.pages.dev/demo/?lang=en"><img alt="Play Interactive Demo" src="https://img.shields.io/badge/Play%20Live%20Demo-0F6B75?style=for-the-badge&logo=googlechrome&logoColor=white"></a>
  <a href="https://agent-canvas-app.pages.dev/"><img alt="Product Site" src="https://img.shields.io/badge/Product%20Site-1E293B?style=for-the-badge&logo=bookstack&logoColor=white"></a>
  <a href="https://x.com/Tangwingho"><img alt="Follow @Tangwingho on X" src="https://img.shields.io/badge/X%20%40Tangwingho-000000?style=for-the-badge&logo=x&logoColor=white"></a>
  <a href="https://www.threads.com/@tomtang3.ai"><img alt="Follow @tomtang3.ai on Threads" src="https://img.shields.io/badge/Threads%20%40tomtang3.ai-101010?style=for-the-badge&logo=threads&logoColor=white"></a>
</p>

<p align="center">
  &#11088; <em>Star this repo if you are tired of reviewing AI-built UI one localhost tab at a time.</em>
</p>

<!-- launch:begin -->
[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [한국어](README.ko.md) · [Nederlands](README.nl.md)

**The visual UI IDE for AI coding agents.**

SwiftUI has Previews. Agent-native web dev had nothing. See every real screen, state, and flow Claude Code or Codex built—then point at one exact bit to refine.

**[Product & multilingual guides](https://agent-canvas-app.pages.dev/) · [Agent walkthrough](https://agent-canvas-app.pages.dev/about/start/) · [Release story](https://agent-canvas-app.pages.dev/about/release/)**

CLI **v0.17.0** · Demo **77 states · 44 flows · 121 playable entries**, including standalone cases. Viewer: English by default + 10 languages. Example app: English and 繁體中文.
<!-- launch:end -->

---

See your real app on one canvas. Try screens and flows, point to an element, and copy a precise change request to Claude Code or Codex. Selected screens render live HTML/CSS/JS. Press Interact to use them in place; follow a flow to pan and zoom to its destination.

**[Play with the English StoolSense canvas →](https://agent-canvas-app.pages.dev/demo/?lang=en)** · [繁體中文示例](https://agent-canvas-app.pages.dev/demo/zh-TW/?lang=zh-TW)
No install, login or API key. [Product site](https://agent-canvas-app.pages.dev/). Explore **77 named states**, labeled flows and
working recording/editing/import/export interactions using synthetic data.
Play **44 interaction flows and all 77 individual cases**, separately or as
one queue. The branching state graph labels success, failure, waiting and
conditional variants using complete real UI screens.

![A failed save, retained draft and successful retry on the English real UI canvas](docs/screenshots/en/playback.jpg)

[How to point at UI and ask for a change](docs/agent-reference.md) · [Contributing](CONTRIBUTING.md) · [Support](docs/support.md)

One runtime serves multiple projects. Each project keeps its **screen catalog, preview adapter, synthetic fixtures and interaction checks**. Components, layouts and CSS come from the application. There is no second design file to synchronize.

The `app-canvas` command remains available for existing scripts. Existing project libraries, preferences and local storage retain their compatibility paths. The installer upgrades unchanged managed skills to `agent-canvas` and preserves user edits.

## Import a website (desktop v1)

**Agent Canvas + an agent** can turn a URL into an editable desktop landscape,
record observed screens/states/flows, and save/reopen local design edits. Use an
existing authorized browser through the packaged DOM reader, or the dedicated
capture browser. No Figma account or model API key is required by the package.
See the [desktop URL import guide](docs/url-import.md) for commands, sign-in,
privacy, editing and fidelity limits. Available in v0.13.0 with the matching CLI and skill. Source-backed and native workflows keep their existing
complete-population contracts. URL projects default to an independent private
library; `projects`, `recover` and `backup` provide discovery, recovery and
portable copies in revisions supporting durable storage. See the guide for
explicit repository ownership and disposable-path acknowledgement.

## Give this to your coding agent

Open your application repository in your agent and paste:

```text
Read https://github.com/tombelieber/app-canvas/blob/main/AGENT_GUIDE.md
and add a completely populated Agent Canvas to this repository. Discover all
screens, components, variants, states and navigation from source. Create the
missing fixtures and web/native render harnesses yourself. Use original UI
code. Reconcile an independent source inventory against rendered cases and
enable the complete-population gates. Continue until the whole UI landscape
is populated and verified; report genuine blockers as incomplete.
```

The [agent guide](AGENT_GUIDE.md) contains installation, integration, coverage,
verification and ongoing maintenance steps. The bundled [React/Vite example](examples/react-vite)
is a runnable reference. It does not require Figma or a particular AI vendor.
An agent that can inspect/edit code and run commands can follow the guide;
Codex and Claude Code also have a bundled skill installer.

The coding agent owns discovery and population; existing stories, previews or
component isolation are not required inputs from the user. Web adapters render
original HTML/CSS/JS. Native UIKit, SwiftUI and Android apps use agent-authored
harnesses to render/capture original UI and populate the same canvas. See the
[native workflow](skills/agent-canvas/references/native.md). The package does not
bundle a universal device renderer; viewer checks and native checks are separate.

## Try the included application

Requires Node.js 22+ and Chromium installed through Playwright. Viewer controls default to English, with a persistent switcher for all 11 launch languages. App screen titles and contents remain in their original language.

```sh
npm install -g github:tombelieber/app-canvas#v0.17.0
agent-canvas browsers
agent-canvas demo
```

On npm 12, if Git admission blocks the install, add `--allow-git=root` to that
`npm install` command. This admits only the requested direct Git dependency;
do not change global npm policy.

Open <http://127.0.0.1:6106>. The bundled StoolSense example contains **77 authored cases** from a real recording app, with synthetic records. Recording, correction, deletion, import, export, navigation and dialogs work locally. It makes no AI calls and needs no account.

The example is a frozen frontend export. In a live project the adapter imports current application code; the source watcher rebuilds the overview. Changing this frozen example does not modify the original application.

Browse by dragging/zooming. Select a screen and press **Interact** or **▶ 操作 App** to
use its controls directly on the canvas. **下一步**, **上一步** and graph edges
select the destination and move the camera there. Esc returns to browsing.
Filtering keeps drafts; **重設** restores only that named preview.
Press **▶ Demo** in the toolbar for a hands-free presentation. It plays the
selected journey or queue; with no selection it plays every authored flow and
standalone case, or the flows related to the page you are browsing.
The audience sees the continuing app, visible action cues, step captions and
progress while the camera follows confirmed screens. Choose all demos, a page
or one flow in the player. Its video-style controls include elapsed time,
approximate remaining time, a step timeline, 0.5×–4× speed, next step and
previous/next Demo. Pause, replay or exit with **Esc**; exiting restores your
browsing scope and panels. Timeline positioning rebuilds the target flow's
required state; skipped demos are labeled separately from completed ones.
Projects with only standalone cases present those conditions with clear labels;
projects without journeys need authored interactions before Demo is available.
Use **播放流程** to run a checked journey, pause, single-step or replay with
fresh fixtures. Flow links navigate between named cases; playback performs
actions in one continuing app session. See [journey authoring](docs/journeys.md).
Choose **全部 Demo** to play the entire reviewed set. Each flow keeps its
own continuing session; the next flow or standalone case starts fresh. A
standalone case starts from its declared fixture condition and checks that
view, including states that require an external login or provider outcome.
It is not presented as a user navigating to every state from one session.
**畫面總覽** shows every complete UI; **狀態圖** connects the same full screens.
A single compact toolbar and collapsible sidebars preserve iPad landscape space.
**顯示其他分支** retains neighboring states while following a selected flow.

The hosted demo also uses this frozen synthetic export. It has no application
backend, production session, real health records or AI requests. Minimal optional tool usage events are separate; see [telemetry controls](docs/telemetry.md).
Saving and deleting affect only the disposable browser preview. GitHub Pages
serves the static files under GitHub's own hosting policies.

## Connect a project

Install the agent skill once, then invoke `$agent-canvas` in the target repository:

```sh
agent-canvas install --target both
```

Targets: `codex`, `claude`, or `both` (default). The installer copies the canonical
[skill](skills/agent-canvas/SKILL.md), metadata and references into
`~/.codex/skills/agent-canvas` and `~/.claude/skills/agent-canvas`. Existing unmanaged
or edited skills are preserved.

This repository owns the canvas, CLI, canonical skill and releases together.
No other skill collection or marketplace is required.

### Standalone Claude plugin

Claude Code users can install the same skill through Agent Canvas's own marketplace:

```sh
claude plugin marketplace add tombelieber/app-canvas
claude plugin install agent-canvas@agent-canvas
```

The plugin supplies the skill; install the CLI with npm as shown above. Choose
either the Claude plugin or `agent-canvas install --target claude` to avoid duplicate
Claude skills. The Codex CLI installer works independently of the Claude plugin.

### Existing Tomstack installations

The complete skill now lives here. Tomstack no longer bundles another copy.
Install the standalone skill before updating the Tomstack bundle:

- For the Tomstack Claude bundle, use the standalone Claude plugin commands above.
- For a skill installed with `skills`, change its source with
  `npx skills@latest add tombelieber/app-canvas --skill app-canvas` and select the
  same target agents.
- CLI-managed copies upgrade with `agent-canvas install --target both` after the
  CLI update. For a manually copied or locally linked skill, preserve the old
  directory or link before installing; the CLI deliberately refuses to overwrite it.

The existing `app-canvas@tomstack` marketplace listing remains a compatibility
entry pointing directly to this repository. New installations can use
`app-canvas@app-canvas` without Tomstack. See [release maintenance](docs/releasing.md).

For manual integration, start with `canvas.config.mjs`:

```js
export default {
  title: "My app",
  port: 6107,
  groups: [{ id: "pages", title: "Pages" }],
  catalog: [
    {
      id: "home",
      group: "pages",
      title: "Home",
      path: "/",
      source: "src/pages/Home.tsx",
      viewport: { width: 390, height: 844 },
    },
  ],
  flows: [], // { from: 'home', to: 'detail', label: 'Open item' }
  journeys: [], // Optional checked sequences; see docs/journeys.md.
  watchPaths: ["src", "ui-review"],
  preview: (ctx) =>
    ctx.createVitePreview({
      appRoot: ".",
      entry: "/ui-review/frame.tsx",
      // Add preview-only SDK aliases and synthetic environment values here.
    }),
};
```

The Vite adapter uses the host project's Vite, aliases, plugins and CSS pipeline. Its preview entry imports the actual app or actual page/provider composition. Inject data at existing dependency boundaries. Do not copy the UI into fixtures. The [StoolSense adapter](examples/stoolsense/canvas.config.mjs) also demonstrates a custom non-Vite renderer.

```js
// In a Vite preview entry, BEFORE importing application modules:
import {
  installPreview,
  ready,
  failed,
  readScenario,
} from "virtual:app-canvas-preview";

const scenario = readScenario(catalog, { key: "my-app" });
installPreview({ handleFetch: syntheticTransport });
// Render the real UI with synthetic identity and API/SDK dependencies.
// Call ready() after the selected case settles; call failed(error) on failure.
```

The transport returns a `Response` for known requests. Unknown fetch requests are rejected and make verification fail. Mock SDK clients separately if your app uses them. The Vite preview sets a local-only resource policy and does not read application `.env` files. Run previews with synthetic data and providers. A custom renderer owns its own transport and resource isolation.

```sh
app-canvas --config canvas.config.mjs
app-canvas --config canvas.config.mjs --check
app-canvas --config canvas.config.mjs --verify
```

`--check` validates the catalog, journeys and configured route coverage. `--verify` renders every registered case, rejects preview errors/unmocked requests, tests the live canvas and every authored journey, then runs your optional `verify({ browser, preview, manifest, canvasOrigin })` interaction function. `--port` overrides an occupied canvas port; the tool never stops another service.

Set `coverage: { requireAllCases: true, requireConnected: true }` once every
catalog state has a checked `kind: "case"` journey and belongs to the state
graph. Adding a state without its case or connection then fails `--check`.
Existing integrations can adopt this incrementally; the UI shows missing
case coverage. The demo enforces both checks.

## Keep coverage honest

Complete **UI delivery** uses the independent [population workflow](skills/agent-canvas/references/population.md):

```sh
app-canvas guide
app-canvas plan --source-root <application> --out ui-review/ui-inventory.json
app-canvas status --inventory ui-review/ui-inventory.json
app-canvas populate --config ui-review/canvas.config.mjs --source-root <application>
# Or run the final gate directly: --ui-complete --source-root <application>
```

These UI-delivery commands are available in v0.13.0;
v0.12.0 does not include them. Pin a qualified commit and read its matching guide.
The coding agent owns source/navigation discovery, all meaningful screens and
states, original UI adapters, page/feature grouping and connected checked flows.
`populate` resumes its authored tasks, reuses intact unchanged artifacts, leases
devices and always performs a fresh final UI gate. New UI deliveries above 128
cases open grouped by page/feature (page depth if features also exceed 128);
“All states”, search and links still reach every case. Existing starting views
remain compatible. An unresolved source UI anchor,
missing state, stale source or missing original-runtime assertion fails. Syntax
anchors assist inspection; they do not infer arbitrary app semantics by themselves.

The existing `--complete` remains the unchanged stricter
[all-source audit](skills/agent-canvas/references/source-audit.md), with version 2
`discover` / `pending` worklists and obligation-linked evidence. Internal audit
checks are separate from missing screens. A UI pass does not make a failed
source audit pass. Legacy `sourceCoverage` / `requireSourceInventory` checks
remain supported. `--check` / `--verify` alone qualify registered cases only.

UI and CSS edits refresh from source. **The agent owns discovering and
registering new states.** Reconcile source discovery with real navigation and
the catalog; never reduce the denominator to easy cases. See the
[completion contract](skills/agent-canvas/references/completion.md).

For React Router JSX/object routes, add an inventory guard:

```js
routeCoverage: [{
  file: 'src/app/router.tsx',
  snapshot: 'ui-review/routes.json',
  // Optional imported path constants:
  maps: [{ file: 'src/routes.ts', name: 'APP_ROUTE' }],
}],
```

Create the reviewed snapshot with `inventoryRoutes` from `@tombelieber/agent-canvas/routes`; store the original route pattern on each base case as `pattern`. A new/changed route, unresolved path expression or page omitted from the catalog fails the check. Redirects are counted separately. This inventory supports the route forms in the repository tests, not every router/framework.

`preview(ctx)` can return `url(screen)`, `build()`, `handle(req,res,url)`, and `close()`. URLs must use loopback HTTP(S). Configs and preview code are trusted local code. The Vite helper and HTML served through `handle` get the shared preview bridge automatically. A custom server on a separate origin must apply `ctx.bridgeHtml(html)` before its application scripts.

The default **畫面總覽** shows complete real HTML/CSS for all named states.
The measurement pass reuses source-rendered DOM and styles in render-only
preview documents; it does not generate screenshots or a second UI. Compatible
screens share one viewport-sized sandbox with isolated DOM trees, avoiding an
iframe per state. The demo has four passive contexts for all 77 screens;
native dialogs retain their own renderer. Zooming reuses the shared DOM.
Selecting a screen loads its original app code; Interact unlocks real controls.
The branching **狀態圖** also displays full screens. Page/feature/depth filters
and playback live in collapsible sidebars, with one 52px toolbar on iPad landscape.
DOM-compatible content uses four touch / eight desktop running-app slots,
including playback. Unsupported drawing/embedded content retains live rendering
and needs project-specific resource checks. Edited frames stay mounted across
filters and modes; explicitly release a retained frame at capacity.
See the [workbench and iPad guide](docs/workbench.md).

DOM measurements and compiled files live under
`node_modules/.cache/app-canvas/`. Source changes reload the previews;
dependency/configuration changes may require restarting the command.
The bundled demo covers 77 cases and 121 playable entries. WebKit iPad emulation
is tested; physical iPad memory pressure and long-session stability need device
validation. Cost still depends on the app.
Overview heights are measured once per source build, avoiding resize feedback
in `vh`/scroll-area layouts. Interactive frames use the configured native
viewport and normal app scrolling, including keyboard focus.

The bridge namespaces `localStorage` and `sessionStorage` per frame and keeps
preview values in disposable tab storage. It preserves them across ordinary
HTML navigation and clears the selected frame on reset. Adapters still own
SDK caches, IndexedDB, service workers and other persistence; supply disposable
implementations. This is fixture isolation for trusted app code, not a security
sandbox for running unknown code.

## Publish a synthetic canvas

The local development server stays loopback-only. A project can separately
provide `preview.exportStatic({ outDir })`: it writes explicitly publishable
frontend assets and returns `{ [caseId]: './frame/index.html?id=case-id' }`.
The shared exporter adds the same live canvas UI, preview bridge and relative manifests:

```sh
app-canvas export --config canvas.config.mjs --out <new-directory>
```

The output works at a domain root or nested path. Export requires every case
to render, refuses an existing output directory and fails without an explicit
static adapter. It does not sanitize arbitrary repositories or turn a live
backend into a static application. Review publication rights, source content,
fixtures, images and the exported artifact before hosting it.

The included StoolSense adapter is already synthetic and exportable. Its
[static asset mapping](examples/stoolsense/static.mjs) is intentionally
specific to that frozen frontend. This repo's GitHub Pages workflow builds and
tests that example on main; it never reads the private StoolSense repository.

## Private review snapshots

To share the current registered cases for browsing without running app code:

```sh
app-canvas export --config canvas.config.mjs --review-only --out <new-directory>
app-canvas export --project <captured-project-directory> --review-only --out <new-directory>
```

For source previews the adapter must explicitly set `exportDom: true`, approving
publication of measured synthetic DOM/CSS. Every registered case must have a
successful DOM snapshot; unsupported surfaces fail rather than disappear.
Captured projects export the saved revision, including studies, without modifying
the originals or publishing undo history. Captured quality and issue labels stay
visible. These exports use the shared viewer with search, page filters, zoom and
reference links. They contain no app interaction, editing, Save, live event feed
or write API. Rebuild to publish a new snapshot. Existing interactive exports are
unchanged. See [self-hosted review](docs/self-hosted-review.md).

## Safari performance measurements

The [physical iPhone Safari benchmark](docs/safari-benchmark-2026-10-18.md)
includes native FPS, sampled process memory and per-trial results. The tested
optimization bundle was not adopted: its footprint increased. The hosted demo
retains the already deployed runtime; no state-of-the-art performance claim is made.

## Related OSS

This is an existing problem with useful existing solutions, not an empty market:

| Project                                                                           | Best fit                                                                                                                                                                                         |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Story Flow](https://storybook.js.org/addons/@zigbang/storybook-addon-story-flow) | Very close alternative: Storybook stories on an interactive flow canvas, variants, coverage and agent authoring support. Consider this first if your app already has suitable full-page stories. |
| [html-flow-board](https://github.com/snowpact/html-flow-board)                    | Interactive HTML flow boards and FlowML authoring.                                                                                                                                               |
| [Playroom](https://github.com/seek-oss/playroom)                                  | Composing real components across viewports.                                                                                                                                                      |
| [React Cosmos](https://github.com/react-cosmos/react-cosmos)                      | Component fixtures and isolated development.                                                                                                                                                     |
| **Agent Canvas**                                                                    | Standalone CLI and project adapters, including non-React renderers, with bounded actual-code previews, camera-following flows and checked journey playback.                                            |

The core canvas uses [React Flow](https://github.com/xyflow/xyflow). App previews
do not require adopting React Flow or Storybook. Native Swift/Kotlin/React Native
UI needs an agent-authored capture/device adapter and native verification
following the bundled workflow; a universal native renderer is not implemented here.

## Develop

```sh
npm ci
npm run check
npm test
npm run test:navigation
npm run test:journeys
npm run test:queue
npm run test:file
npm run test:all-cases
npm run test:browser
npm run test:onboarding
npm run build:demo
npm run test:static
npm run check:privacy
npm run pack:check
```

[MIT](./LICENSE) &mdash; Built by Tom Tang ([X `@Tangwingho`](https://x.com/Tangwingho) &middot; [Threads `@tomtang3.ai`](https://www.threads.com/@tomtang3.ai) &middot; [GitHub `@tombelieber`](https://github.com/tombelieber)). See [third-party notices](THIRD_PARTY_NOTICES.md) and [example provenance](examples/stoolsense/provenance.json).
