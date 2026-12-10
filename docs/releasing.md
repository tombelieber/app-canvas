# Release Agent Canvas

Release the runtime, CLI, skill, references and marketplace together from this
repository. The local release harness qualifies the exact clean commit.

## Prepare and qualify

1. Update `package.json`, `package-lock.json`, `.claude-plugin/plugin.json`,
   the pins in `README.md`, `AGENT_GUIDE.md` and `skills/agent-canvas/SKILL.md`,
   and the matching `CHANGELOG.md` entry. Run `npm run docs:generate` to refresh
   all localized pins. See [product localization](localization.md).
2. In a clean candidate checkout, use Node 26 and run `npm ci`,
   `npm ci --prefix services/cloud` and `npx playwright install chromium webkit`.
   On Linux, install Xvfb for the rendered WebKit tablet gate.
3. Run `npm run ship:check`. It runs `check:fast`, every unit test, privacy
   checks, both strict Claude manifest validations, SHA-256 verification of a
   fresh tarball, and the full local browser shards. The onboarding shard
   exercises the exact packed CLI and both harness skills in disposable homes.
   Qualification also installs the currently published package and upgrades to
   the candidate, checks preservation of edited and unmanaged skills in the unit
   suite, and verifies the standalone Claude marketplace.
4. Recheck the promotable base and land the exact candidate on canonical
   `main`. Requalify if the commit changes. Create the new `v<package version>`
   tag on that commit before publishing the GitHub release. Published tags stay
   immutable.

## Publish and verify

- Run `npm run ship:site` for the Cloudflare product site. It builds
  `.artifacts/product`, checks exported assets for privacy and deploys with
  `wrangler pages deploy .artifacts/product --project-name agent-canvas-app --branch main --commit-hash <qualified-commit>`.
  The destination must be fresh. Use `--product-dir <path>` to retain an older
  build. Wrangler needs access to the existing Pages project.
- Run `npm run ship:release` after the same commit is live. It verifies the
  remote tag and hosted viewer, takes release notes from the matching changelog
  entry, uploads the tarball and `SHA256SUMS`, and verifies the anonymously
  downloaded assets, both installation sources, both skills and the standalone
  Claude marketplace. The command needs GitHub release permissions.
- Run `npm run ship` to do both in one qualification. Each command accepts
  `-- --dry-run` to print its plan. Receipts and artifacts are retained under
  `.artifacts/local-ship/`. If public verification fails, use them to check
  which mutation landed and resume verification of that exact revision and
  digest before attempting any further publication.

On npm 12, GitHub-source install may require `--allow-git=root` for the direct
requested repository. Scope the option to that install command. A checksummed
`.tgz` install needs no Git admission.

## Hosted product and demo

The product site at https://agent-canvas-app.pages.dev/ serves the landing
page at `/`, the complete synthetic demo at `/demo/`, localized guides under
`/about/`, search files, a real 404, and `build.json` identifying the deploy.
The local browser shards retain the synthetic viewer regression gates formerly
run on GitHub Pages. Existing GitHub Pages links remain a legacy snapshot.

Shipping requires production alias, commit/version, 404, canonical and redirect
checks plus the hosted demo's cases, journeys, downloads and reference-copy
proof. When the event contract changes, qualify and deploy a compatible
collector first. Trace an explicitly marked internal canary UUID through
collector ingestion to PostHog and exclude it from external activation.
Keep collector secrets out of published assets.
