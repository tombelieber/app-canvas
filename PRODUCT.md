# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Engineers, designers, and solo builders using coding AI agents (Claude Code, Codex, and similar CLI agents) to ship real web and native UIs faster than tab-by-tab manual review can keep up.

## Product Purpose

Agent Canvas is the visual UI IDE for the post-AI era. SwiftUI has Xcode Previews and Kotlin has Compose Previews, while agent-native web development had nothing built for seeing and refining full applications at once. Agent Canvas renders every implemented screen, named condition (normal, empty, loading, error, denied, dialog, recovery), viewport, and trigger-to-screen flow on one live visual canvas—so builders can zoom out for the full picture and click one exact UI element to hand a source-linked change reference back to Claude Code or Codex.

## Positioning

Unlike clicking through `localhost` one route at a time, maintaining human-authored Storybook `.stories` files for isolated components, or letting static Figma mockups drift from shipped code, Agent Canvas uses the application's actual running HTML/CSS/JS with disposable synthetic fixtures, gives global Theme/Language and multi-select Phone/iPad/Desktop controls, traces explicit trigger arrows, hot-reloads in place without resetting pan/zoom, and copies exact source-linked element references for your coding agent—with zero model API calls, no login, and MIT open-source licensing.

## Operating Context

- Static marketing site hosted at `https://agent-canvas-app.pages.dev/` (built into `.artifacts/product` via `npm run build:product`), with the full interactive 77-state synthetic demo live on the same origin at `/demo/`.
- 11 localized documentation/marketing languages (`en`, `zh-TW`, `zh-CN`, `ja`, `es`, `fr`, `de`, `pt`, `it`, `ko`, `nl`) generated from `launch/locales/*.json` with strict schema parity and strict locale-matched screenshot policy (`en` and `zh-TW` only; zero mismatched-locale screenshots on the other 9 locales).
- Zero external font CDNs, zero third-party ad/marketing trackers, self-hosted fonts only (`launch/assets/fonts/*.woff2`), optional opt-in anonymous telemetry strictly separated from app data.

## Capabilities and Constraints

- Live demo (`StoolSense`) has 77 authored states, 44 flows, 121 playable entries (`examples/stoolsense/catalog.json`), running locally in the browser with synthetic data and zero backend/login/API key.
- CLI install uses the pinned GitHub release (`npm install -g github:tombelieber/app-canvas#v0.17.0` / `npm install --save-dev github:tombelieber/app-canvas#v0.17.0`), Node.js 22+.
- Native UIKit, SwiftUI, and Android integrations require project-specific original-runtime harnesses and captures; native captures are not interactive native controls inside the browser.

## Brand Commitments

- Honest engineering craft: zero fabricated enterprise customer logos, zero invented testimonials, zero countdown/scarcity gimmicks, zero fake macOS window chrome, zero purple/neon AI-slop aesthetics.
- Signature brand color: Agent Canvas Studio Teal (`#0f6b75` / `#156872`) paired with pure architectural light paper (`#ffffff` / `#f6f8f8`), deep editorial ink (`#090d11`), and obsidian code/agent consoles (`#0c1217`).

## Evidence on Hand

- Verified real product captures in `docs/screenshots/{en,zh-TW}/{overview.jpg,flow.jpg,playback.jpg,reference-desktop.png,reference-phone.png}`.
- Live runnable synthetic demo at `/demo/` built from the exact same `v0.17.0` codebase.
- Automated Playwright verification across all 11 locales at 390px, 1024px, and 1366px on Chromium and WebKit (`tests/launch.browser.mjs`), unit checks (`tests/launch.test.mjs`), privacy audit (`scripts/privacy-check.mjs`), and npm tarball audit (`npm run pack:check`).

## Product Principles

- Real product over mockups: show actual screens and allow launching the real interactive canvas right in-page.
- Trust beats hype: state honest limits (native harnesses, coverage boundaries, synthetic demo scope) directly on the page.
- Frictionless first success: one-click copyable CLI command and one-click live demo right in the hero.
