---
name: Agent Canvas
description: Pure Architectural Light Drafting Studio — visual UI IDE for AI coding agents.
colors:
  primary: "#0f6b75"
  primary-hover: "#0b555d"
  primary-soft: "#f0f8f8"
  primary-border: "#8ec5cb"
  paper: "#ffffff"
  mineral: "#f6f8f8"
  rule: "#e5eaec"
  frame: "#d4dde0"
  ink: "#090d11"
  body: "#45535e"
  muted: "#5a6975"
  console: "#0c1217"
  console-rule: "#1e2b35"
  console-ink: "#eaf1f4"
  console-active: "#132c33"
  syntax-key: "#5ed0da"
  syntax-string: "#e9ba73"
  syntax-comment: "#8ea3b0"
typography:
  display:
    fontFamily: "\"Schibsted Grotesk\", -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(42px, 5.4vw, 72px)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "\"Schibsted Grotesk\", -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(28px, 3.6vw, 48px)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.035em"
  title:
    fontFamily: "\"Schibsted Grotesk\", -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(19px, 2vw, 25px)"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.035em"
  body:
    fontFamily: "\"IBM Plex Sans\", -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  mono:
    fontFamily: "\"JetBrains Mono\", ui-monospace, SFMono-Regular, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.7
rounded:
  xs: "3px"
  sm: "5px"
  md: "10px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "48px"
  section: "clamp(64px, calc(28px + 6.8vw), 104px)"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
    height: "46px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.paper}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
    height: "46px"
  cli-pill:
    backgroundColor: "{colors.console}"
    textColor: "{colors.console-ink}"
    rounded: "{rounded.sm}"
    padding: "5px 5px 5px 12px"
    height: "46px"
  split-console:
    backgroundColor: "{colors.console}"
    textColor: "{colors.console-ink}"
    rounded: "{rounded.md}"
---

# Design System: Agent Canvas

## Overview

**Creative North Star: "The Architectural Drafting Studio"**

Agent Canvas is a post-AI visual UI IDE for inspecting and refining real applications built by coding agents. Its visual language behaves like a daylight architectural drafting table: pure studio white and calm mineral paper structured by crisp `1px` hairlines, paired with high-contrast obsidian consoles reserved strictly for executable commands and agent change references.

Every surface earns its weight through real product artifacts—actual running `StoolSense` captures, live same-origin canvas mounting, and source-linked reference JSON—never decorative eyebrow tags, fake macOS window chrome, purple/neon glows, or fabricated enterprise logo walls.

**Key Characteristics:**
- Daylight drafting paper (`#ffffff` / `#f6f8f8`) with subtle canvas gridline orientation solely under the product hero.
- Single chromatic accent: Agent Canvas Studio Teal (`#0f6b75`), reserved for primary actions, live canvas triggers, active split-pane state, and the highlighted comparison column.
- Self-hosted variable WOFF2 typography (`Schibsted Grotesk` + `IBM Plex Sans` + `JetBrains Mono`) with zero external font CDNs or third-party trackers.
- Consistent `1.6px` stroke inline SVG iconography; zero Unicode glyphs or emojis standing in for icons.

## Colors

A disciplined daylight neutral architecture anchored by one functional teal accent and an obsidian code surface.

### Primary
- **Studio Teal** (`#0f6b75`): Primary CTA fill, links, active split-pane step pill, checkmarks, focus rings, and the Agent Canvas column border in the comparison table.
- **Deep Studio Teal** (`#0b555d`): Hover and active state for primary buttons and links.
- **Teal Mist** (`#f0f8f8`): Soft surface tint for the highlighted comparison column, subtle hover states, and active language items.
- **Teal Hairline** (`#8ec5cb`): Border tint for secondary interactive controls and `::selection` highlight.

### Neutral
- **Studio Paper** (`#ffffff`): Primary ground for hero, comparison table, cards, and sticky header.
- **Mineral Band** (`#f6f8f8`): Alternating full-width surface separating narrative acts without card nesting.
- **Drafting Rule** (`#e5eaec`): Subtle `1px` structural section dividers and table row hairlines.
- **Frame Border** (`#d4dde0`): Crisp `1px` containment borders around interactive stages, bento entries, and controls.
- **Obsidian Ink** (`#090d11`): Primary headings and emphasized table cells.
- **Slate Body** (`#45535e`): Body copy and navigation links (exceeds WCAG AA contrast on both paper and mineral bands).
- **Muted Technical** (`#5a6975`): Metadata, captions, and secondary labels.
- **Obsidian Console** (`#0c1217`): High-contrast dark surface strictly for the copyable CLI pill, split-pane Agent Reference Console, and local setup terminal, with `#1e2b35` internal hairlines and `#eaf1f4` ink.

### Named Rules
**The One Voice Rule.** Studio Teal (`#0f6b75`) is the sole chromatic voice across the entire site; never introduce competing blue, purple, or neon gradients.
**The Console Contrast Rule.** Dark obsidian surfaces (`#0c1217`) appear only where real commands or copyable agent references live—never as decorative hero cards.

## Typography

**Display Font:** `Schibsted Grotesk` (self-hosted WOFF2, fallback `-apple-system, BlinkMacSystemFont, sans-serif`)
**Body Font:** `IBM Plex Sans` (self-hosted WOFF2, fallback `-apple-system, BlinkMacSystemFont, sans-serif`)
**Label/Mono Font:** `JetBrains Mono` (self-hosted WOFF2, fallback `ui-monospace, SFMono-Regular, monospace`)

**Character:** `Schibsted Grotesk` brings crisp Nordic editorial authority to headlines without the overused AI-startup defaults, while `IBM Plex Sans` delivers durable technical clarity across long multilingual walkthroughs and `JetBrains Mono` anchors CLI and JSON references.

### Hierarchy
- **Display** (`700`, `clamp(42px, 5.4vw, 72px)`, line-height `1.0`, tracking `-0.035em`): Hero headline only.
- **Headline** (`700`, `clamp(28px, 3.6vw, 48px)`, line-height `1.1`, tracking `-0.035em`): Major section headings with `text-wrap: balance`.
- **Title** (`700`, `clamp(19px, 2vw, 25px)`, line-height `1.2`): Bento card titles, readout headings, and step titles.
- **Body** (`400`, `16px`, line-height `1.6`, measure `56–72ch`): Explanatory copy, comparisons, and FAQ answers.
- **Mono** (`400–600`, `12–13px`, line-height `1.7`, `tabular-nums`): CLI pills, syntax-highlighted agent references, and shell blocks.

### Named Rules
**The Proportional Punctuation Rule.** Keep `font-variant-numeric: normal` on headings and body prose so `Schibsted Grotesk` punctuation kerning stays tight; apply `tabular-nums` strictly on code, tables, counts, and version badges.

## Layout

Content aligns to a `1200px` architectural container with fluid horizontal gutters (`clamp(20px, 4vw, 48px)`) and alternating full-bleed bands (`#ffffff` / `#f6f8f8`) spaced on a shared vertical rhythm (`clamp(64px, calc(28px + 6.8vw), 104px)`).

The hero product showcase centers inside `980px` so the real Agent Canvas overview sits immediately in the first viewport at both `1440x900` and `390x844`. Below `760px`, multi-column split stages, bento grids, and hairline strips stack cleanly to single-column with zero horizontal page overflow (`scrollWidth <= innerWidth`), while wide comparison tables scroll inside an accessible `.compare-scroll` region.

## Elevation & Depth

Surfaces are strictly flat throughout—no drop shadows anywhere. Depth and hierarchy come solely from crisp `1px` hairlines (`#e5eaec`, `#d4dde0`, `#cbd6d9`), alternating tonal bands (`#ffffff` vs `#f6f8f8`), and high-contrast obsidian console insets (`#0c1217`).

### Named Rules
**The Flat-By-Default Rule.** Never pair `1px` borders with ambient drop shadows on any container, showcase frame, bento card, or button; declare structural boundaries strictly through hairline strokes and tonal shifts.

## Shapes

Sharp, engineered radii keep controls purposeful and un-toy-like: crisp `5px` corners on buttons and CLI pills, `3px` on compact inline controls, `10px` on major architectural containers (`.product-proof`, `.split-stage`, `.bento-entry`, highlighted comparison column), and `999px` strictly on the split-pane step selector pills.

## Components

### Buttons
- **Shape:** Crisp engineered rectangle (`5px` radius, `46px` minimum touch height).
- **Primary:** Solid Studio Teal (`#0f6b75`) with pure white (`#ffffff`) bold text and `16px` inline SVG icon.
- **Hover / Focus:** Deepens to `#0b555d` on hover (`180ms cubic-bezier(0.22, 1, 0.36, 1)`); `2px solid #0f6b75` focus ring with `2px` offset.
- **Secondary:** Pure white (`#ffffff`) surface, `1px solid #d4dde0` border, obsidian ink (`#090d11`); shifts to `#f0f8f8` background and `#8ec5cb` border on hover.

### Copyable CLI Pill
- **Style:** Obsidian surface (`#0c1217`), `1px solid #1e2b35` border, `5px` radius, `46px` height, `JetBrains Mono` command with `#5ed0da` `$` prompt and embedded `Copy` button confirming `Copied`.

### Synchronized Split-Pane Stage
- **Corner Style:** `10px` radius, `1px solid #d4dde0` outer border.
- **Structure:** Left `5fr` obsidian Agent Reference Console (`01 Zoom out` · `02 Trace flows` · `03 Click 1 exact bit` horizontal pill tabs, syntax-highlighted JSON, in-console `.stage-readout` heading/explanation, and `Copy` + `Agent guide` action row) paired with right `7fr` pure-white product proof that dynamically swaps between real `overview.jpg`, `flow.jpg`, and `reference-desktop.png`/`reference-phone.png` captures (defaulting to step 2 `03 Click 1 exact bit` on screenshot locales; clean geometric workflow SVG on non-screenshot locales).

### Comparison Table
- **Structure:** Full-width architectural table inside a horizontal scroll region; column 2 (`Agent Canvas`) enclosed in a continuous `1.5px solid #0f6b75` rounded column frame (`10px` top/bottom radii) with `#f0f8f8` wash and inline SVG teal checkmarks.

### Navigation
- Sticky `60px` studio-paper header (`1px solid #e5eaec` bottom rule), centered navigation links, accessible `<details>` 11-language switcher with rotating `16px` SVG chevron.

## Do's and Don'ts

### Do:
- **Do** self-host every font file under `launch/assets/fonts/` and reference relative `./fonts/*.woff2` paths.
- **Do** show real locale-matched product screenshots (`en` and `zh-TW` only) and clean geometric vector diagrams where localized screenshots do not exist.
- **Do** theme browser surfaces (`::selection`, `caret-color`, `:focus-visible`, custom scrollbars inside `<pre>`).
- **Do** allow visitors to mount the real same-origin `/demo/` canvas in-page via `.stage-live-toggle`.

### Don't:
- **Don't** add eyebrow/kicker labels above headings, fake macOS traffic-light window dots, or miniature CSS wireframe cards pretending to be app screens.
- **Don't** use external font CDNs, third-party ad trackers, gradient text, purple/neon glows, or fabricated enterprise logo walls.
- **Don't** use Unicode symbols (`▶`, `↗`, `⌄`, `✓`) as UI icons—always draw crisp `1.6px` stroke inline SVGs.
- **Don't** fall back to English screenshots on translated pages.
