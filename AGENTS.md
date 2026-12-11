# Agent Canvas maintenance

This repository owns the canvas runtime, CLI, canonical `skills/agent-canvas`
contract, references, install channels and releases. Keep them in sync here.
App-specific inventories, fixtures, adapters and captures belong in the target
application. Preserve complete population and the native-runtime contracts.

## Local development

Use Node 26 from `.nvmrc` and install with `npm ci`. The package supports Node 22+
for consumers. `npm run prepare` registers the local Git hooks.

- `npm run check:fast` runs Biome and the vendored harness lint, including
  syntax, architecture, privacy and metadata checks.
  `npm run check` also runs every unit test. `npm run test:fast` skips only the
  real lock-heartbeat suite.
- `npm run verify:affected` runs the fast gate and affected unit tests. Use
  `--with-browser` for the selected browser shards or `--all` for full coverage.
  Use `--plan` to preview the checks.
- `npm run test:shards` runs the local viewer and packaged onboarding gates.
  Install Playwright Chromium and WebKit and run `npm ci --prefix services/cloud`
  before full browser qualification.
- `npm run worktree:new` creates isolated checkouts with offline-first installs.
  `npm run dev:demo` starts the demo on an ephemeral port and logs to
  `.artifacts/dev/`. Use `npm run perf:stats` to read local harness timings.
- After changing locales or telemetry validation, run `npm run sync:cloud-contract`
  to sync the isolated Worker from the package's canonical sources.

## Releases

Follow [docs/releasing.md](docs/releasing.md). Keep package, lockfile, plugin
version and install pins in sync. Qualify the exact clean commit with
`npm run ship:check`. Use `npm run ship:site` and `npm run ship:release` for local
promotion. Keep the full hosted demo regression gates and verify the public
assets, independent installations and hosted commit before reporting shipment.
