# npm publishing and MCP Registry in the template: design

Date: 2026-12-06. Status: draft for the user's review.

## Intent

`subharness-plugin` publishes its MCP server (`mcp/`) to npm and lists it in the official MCP
Registry with three hand-written workflows (`npm-relay.yml`, `npm-publish.yml`, `mcp-registry.yml`);
the relay goes away in this design.
They work (v0.3.0 shipped through them). Fold them into the shared CI and the template so any
plugin made from the template gets them from a few lines of `plugin.config.json`.

Why now: the user also wants to publish opencode plugins later, and opencode plugins *are* npm
packages: the root `package.json`, which the generator always writes, gets an `exports` map
when `harnesses.opencode` is on. Pi packages are similar (`pi` key, `pi-package` keyword). So the npm
plumbing should not assume "the package is an MCP server in `mcp/`".

Scope decision (the user, 2026-12-06): build only the role that has been tried, the MCP server
package in a subfolder ("approach A"). Do not build the root-package role (opencode or Pi plugin)
now, but avoid anything that obviously gets in its way. That role is added when its first plugin
(likely `custom-compaction`, which is pure behavior and so benefits most from a native opencode
or Pi plugin) tries it end to end.

## Goals

- One config block describes a plugin's npm packages (one or more); the generator writes only the workflow callers
  it needs.
- The logic lives once, in reusable workflows in the CI repo (`ci.repo`, `rjstone/plugin-marketplace`),
  called by thin generated callers, like `check.yml` and `release.yml` today (the user picked this,
  2026-12-06).
- Version sync (package.json, lockfile, `server.json`) and its CI check move from subharness's own
  scripts into template-shared code.
- subharness moves onto the shared version with no change on npmjs.com or in its GitHub settings.

## Non-goals

- The root-package role (opencode plugin, Pi package, a CLI at the root). Not built, not tested.
- Registries other than npm and the MCP Registry (e.g. PyPI for docshelf's Python server).
- The other saved-up template changes (the `maintenance` branch pattern, the README / REFERENCE.md
  split, the Cursor inline-MCP fix). Separate, smaller changes.

## Anti-goals (a failure even if it works)

- Anything that forces deleting and recreating subharness's npm trusted publisher. npm checks the
  **calling** workflow's file name (`npm-publish.yml`) and the environment (`npm`); both are fixed
  once created. Callers keep exactly these names.
- Widening where credentials live: `NPM_TOKEN` stays an environment secret of `npm`, `id-token:
  write` stays on the publish job only, the verify job stays credential-less.
- Losing any of the hardening from subharness PR #9 (registry value validation, pre-release skip,
  pre-release core comparison, tag and mcpName checks).

## Constraints (checked)

- npm docs (docs.npmjs.com/trusted-publishers, read 2026-12-06): with `workflow_call`, validation
  checks the calling workflow's file name; `id-token: write` must be granted in both the caller and
  the called workflow. A new trusted publisher must complete a publish within 2 days. The docs do
  not say a trusted publisher can be set up before a package exists, so the token path for a
  package's first publish stays.
- GitHub: a reusable workflow's job that names `environment: npm` gets that environment's
  protection rules (wait timer, tag rule) and its secrets. Environment secrets cannot be passed
  from the caller, so `NPM_TOKEN` is read inside the called job.
- Triggers (`workflow_run`, `schedule`, `workflow_dispatch`) must sit in the caller; reusable
  workflows only have `workflow_call`.
- Events caused by `GITHUB_TOKEN` start no workflow run, except `workflow_dispatch` and
  `repository_dispatch` (GitHub docs, "Triggering a workflow from a workflow"). The release
  workflow tags and creates the GitHub Release with `GITHUB_TOKEN`, so `on: push: tags` or
  `on: release` never fires. `on: workflow_run` does fire but runs on the default branch, not the
  tag: the `npm` environment's `v*.*.*` deployment rule would refuse it, and provenance would name
  `main`. So the publish must be a `workflow_dispatch` on the tag. `plugin-release.yml` already
  dispatches the caller's `check.yml` this way (caller grants `actions: write`).
- Shared CI scripts are fetched by the reusable workflow from its own repo and commit
  (`job.workflow_repository`, `job.workflow_sha`), as `plugin-release.yml` does.
- Actions are pinned to commit SHAs.

## Approaches considered

1. **Reusable workflows in the CI repo, thin generated callers.** Chosen. Same shape as
   check/release; a fix reaches every plugin at once. Trade-off: publishing depends on the CI repo
   at `ci.ref` (`main`), which releases already do.
2. **Full workflows generated into each repo.** Self-contained and auditable, but about 300 lines
   of YAML in the generator, and every fix needs a template release plus a drift sync per plugin.
3. **npm publish as a job in `release.yml`.** Fewer files, but the trusted publisher would
   have to point at `release.yml` (recreate subharness's) and the main release workflow would hold
   publish rights.

## Design

### Config

New optional block in `plugin.config.json`: an array of packages (type `NpmPackage[]` in
`scripts/types.ts`; the user, 2026-12-06: an array from the start, since a plugin may ship several
MCP server packages and changing an object to an array later breaks every plugin's config):

```json
"npm": [
  { "dir": "mcp", "registry": "io.github.rjstone/subharness", "checkScript": "bundle:check" },
  { "dir": "mcp-other" }
]
```

Each entry:

- `dir` (required): folder of the package, relative to the repo root. Only a subfolder is supported
  now; the generator rejects `"."` with "the root-package role is not supported yet" (so the value
  is reserved, not misread).
- `registry` (optional): the MCP Registry name. Present = the entry is listed in the registry
  caller and its `server.json` is checked.
- `serverJson` (optional, only with `registry`): path of that entry's registry file, relative to
  the repo root; default `server.json`. A second registry entry must set it (e.g.
  `mcp-other/server.json`, or `server-other.json` to keep it out of the package).
- `checkScript` (optional): an npm script in the package that the verify job runs after
  `npm ci --ignore-scripts` (subharness: `bundle:check`). Omitted = none.
- Contract (my call): the published contents are what is committed in `dir`; the publish job runs
  no install and no build. A package with a build step commits its output, and `checkScript` must
  prove that output is current. Building at publish time is out of scope (the root-package trial
  may need it).
- The npm package name is read from `<dir>/package.json` at generate time; it is not repeated in
  the config.

Across entries, the generator rejects: an empty array, a repeated `dir`, a repeated npm package
name, a repeated `registry`, and two registry entries with the same `serverJson`. Every package
gets the plugin's version (one release publishes all of them).

opencode and Pi together are **one** package, not two: the generated root `package.json` carries
both the `exports` map and the `pi` key (superpowers ships the same way). So the root-package role
will be at most one entry with `dir: "."`.

No `role` field yet: there is one role. The root-package role will most likely be `dir: "."`
plus whatever that trial shows it needs.

### Reusable workflows (CI repo)

- No relay (the user, 2026-12-06). subharness's `npm-relay.yml` watched `release` finish
  (`workflow_run`), looked up the tag and dispatched `npm-publish.yml`; it existed because the
  shared release workflow was not to change during a one-repo trial. Instead, `plugin-release.yml`
  gets a boolean input `npm-publish` (default false): after the tag and the GitHub Release exist,
  in every release path (release commit pushed, manual run, tag pushed by hand), it dispatches
  the caller's `npm-publish.yml` with `ref=refs/tags/vX.Y.Z`, in a job that holds only
  `actions: write`. A failed dispatch is a warning (like the `check.yml` dispatch), not a failed
  release; the fix is to run `npm-publish.yml` on the tag by hand. The dispatched run is a
  top-level `npm-publish.yml` run on the tag, so the trusted publisher and the environment rule
  are unchanged.
- Release gate (the user, 2026-12-06). Today nothing gates a release on the repo's checks: on a
  manual run, `plan` runs `scripts/release.sh` (which may rebuild a bundle in `release-extra.sh`)
  and `push` commits and tags the result unchecked; a pushed release commit's own `check.yml` runs
  beside the release, not before it. With npm publishing chained to the release, that matters
  more. So `plan` runs `bash scripts/ci.sh` on the tree it is about to release, before anything is
  committed, tagged or published: in every path (release commit, manual run after `release.sh`,
  hand-pushed tag), and skipped with a notice when the repo has no `scripts/ci.sh` (as
  `plugin-check.yml` does). It runs under `plan`'s existing rules (read-only token, no secrets,
  Node 22, public npm registry, the job's 15-minute limit) with `CI_BASE_SHA` and `CI_BADGES`
  unset, which `ci.sh` must already tolerate. A failure fails `plan`, so `push`, `publish`,
  `start-check`, the npm dispatch and `notify` don't run. `claude plugin validate` stays in
  `check.yml` only (it needs the Claude CLI).
- `start-check` stays: it is not a gate. A manual run's release commit is pushed with
  `GITHUB_TOKEN`, so its `check.yml` never starts by itself, and `main`'s newest commit would have
  no check status and stale badges. Its comment in `plugin-release.yml` is rewritten to say so
  plainly, starting "start-check, for the status and badges: ..." (the user, 2026-12-06: the
  purpose of the non-gating run was not obvious).
- `plugin-npm-publish.yml`: today's `verify` and `publish` jobs, parameterized:
  inputs `package-dir`, `check-script`, `npm-version` (default the pinned `11.21.3`), `use-token`
  (boolean; the caller passes `${{ vars.USE_TOKEN == '1' }}`). The publish job keeps
  `environment: npm` and reads `secrets.NPM_TOKEN` there. Generated README and LICENSE as today.
- `plugin-mcp-registry.yml`: today's `check` and `publish` jobs. Inputs `mcp-name`, `npm-package`,
  `package-dir`, `server-json` (default `server.json`), `publisher-version` (default `v1.8.21`). All of PR #9's checks kept verbatim except
  that names and paths come from inputs.
- `ci/npm-readme.mjs` (shared script, fetched from `job.workflow_repository` at `job.workflow_sha`
  like the release scripts, so the publish job runs no script from the plugin repo while holding
  credentials): based on `mcp/scripts/npm-readme.mjs`, which today hard-codes the repo URL and
  computes `<root>/mcp/README.md` from its own location. The shared one takes
  `node npm-readme.mjs <repo-url> <repo-root> <package-dir> <tag>` and reads `<repo-root>/README.md`,
  writes `<repo-root>/<package-dir>/README.md`. Its link-rewrite unit tests move with it.
- Inputs are passed to shell steps through `env:`, never interpolated into `run:`.

### Generated callers (template generator)

Written by `scripts/generate.ts` only when `npm` is set, with the same header style as the other
callers ("Generated from plugin.config.json ... don't edit by hand"):

- `.github/workflows/release.yml` (already generated): passes `npm-publish: true` when `npm` is
  set. Its job already grants `actions: write`.
- `.github/workflows/npm-publish.yml`: `on: workflow_dispatch`; one job with a static
  `strategy.matrix.include` (one item per entry, written by the generator) and `fail-fast: false`,
  so one package's failure doesn't cancel the others and "Re-run failed jobs" retries only it;
  grants `contents: read`, `id-token: write`; calls `plugin-npm-publish.yml` with `package-dir`,
  `check-script`, `use-token`. File name fixed (trusted publisher): every package's trusted
  publisher on npmjs.com names this file and environment `npm`. The reusable workflow's
  concurrency group includes the package dir.
- `.github/workflows/mcp-registry.yml` (only when some entry has `registry`):
  `schedule: "17 */6 * * *"` and `workflow_dispatch`; a static matrix over the registry entries,
  `fail-fast: false`; grants `contents: read`, `id-token: write` (registry OIDC login; a called
  workflow can only narrow permissions); calls `plugin-mcp-registry.yml` with `mcp-name`,
  `npm-package` (read from `<dir>/package.json`), `package-dir`, `server-json`. Concurrency group
  per `mcp-name`.

Like `notify-marketplace.yml` (my call, following that precedent), these callers are written while
their config is set and never deleted by the generator, so a hand-kept copy is never lost. They
stay out of `FIXED_OUTPUTS` / `ownedOnDisk()`. AGENTS.md says to delete them by hand when `npm`
(or `registry`) is removed.

### Version sync and checks (template-shared)

- `scripts/release.sh`: after the generator and before `release-extra.sh`, for each entry:
  `npm version X.Y.Z --no-git-tag-version --allow-same-version` in `<dir>` (updates the lockfile),
  and with `registry`, set `.version` and `.packages[].version` in its `serverJson`.
- `scripts/build.ts --check` fails (only under `--check`: `release.sh` runs the generator in write
  mode before the sync, so write mode must not fail on these). Every plugin's `scripts/ci.sh` starts
  with the template's three checks, including `node scripts/build.ts --check`, and `check.yml`
  runs `ci.sh`. It fails, with the fix command,
  when, for any entry: `<dir>/package.json` version != config version; with `registry`:
  `<dir>/package.json` `mcpName` != `registry`, the `serverJson` file is missing, its `name` !=
  `registry`, any of its versions != config version, `packages[0].identifier` != the package name,
  or `repository.subfolder` != `dir`.
- `server.json` files stay hand-written (its environment variables and descriptions are the plugin's
  own); the generator checks it, never writes it.
- `release-extra.sh` stays the plugin's own hook for package-specific steps (subharness: `npm ci`
  and the bundle rebuild).

### Template docs

- AGENTS.md (template-reference part): an "npm package and MCP Registry" section: the config
  block, the generated files, the one-time setup (npm environment with a 2-minute wait and tag
  rule `v*.*.*`, first publish with `USE_TOKEN=1` and an `NPM_TOKEN` environment secret, then the
  trusted publisher for `npm-publish.yml` + environment `npm`, then remove the token), and the
  2FA approval of each staged release.
- README / REFERENCE of the template: a short mention and a link to that section.

### Not getting in the way of the root-package role

- No step assumes `dir != "."` beyond the explicit "not supported yet" error, which is the one
  place to lift.
- README and LICENSE generation is a step of its own (a root package already has both).
- Version sync for a root package will come from the generator (it already writes the root
  `package.json` with the config version), so `release.sh`'s sync is keyed on "subfolder package".

### Rollout (template-shared files change in the template first)

1. CI repo: the two new reusable workflows; in `plugin-release.yml` the `npm-publish` input, the
   `ci.sh` gate in `plan` and the `start-check` comment; `ci/npm-readme.mjs` and tests; its self-test covers
   them as far as it can without publishing. PR; the user merges.
2. Template: `types.ts`, `generate.ts`, `build.ts --check`, `release.sh`, `.tests/build.test.ts`
   (config block on and off, rejection of `"."`, each check failure), AGENTS.md section. The
   template itself has no `npm` block. PR; the user merges.
3. subharness: apply the template files with the drift script; add the `npm` block; delete the
   hand-written workflows (now generated) and `npm-relay.yml` (gone; it must go in the same PR,
   or a release would dispatch `npm-publish.yml` twice), `mcp/scripts/npm-readme.mjs` and its types and tests,
   the version checks in `scripts/ci.sh`, and the version lines in `release-extra.sh`. Generated
   callers keep the names `npm-publish.yml` and `mcp-registry.yml`. PR; the user
   merges.
4. Verify on subharness after the merge:
   - Dispatch `mcp-registry.yml`: the check job reports "in sync" for 0.3.0 (no publish).
   - No re-publish attempt of v0.3.0 (my call): it is unknown whether `npm stage publish` refuses an
     existing version at stage time or leaves a pending staged item, so it proves nothing safely.
   - The real proof of OIDC through the reusable workflow is the next release (0.3.1 or later),
     when the user asks for one. If it fails with ENEEDAUTH, nothing is published; fix and
     re-dispatch `npm-publish.yml` on the tag.

## Left to the builder

- Exact input names and defaults, and step wording, as long as the behavior above holds.
- Whether `npm-readme.mjs` keeps its link-rewrite tests in the CI repo's existing test runner or a
  new one.
- How `build.ts --check` phrases each error (it must name the fix).
- Whether the CI repo's self-test can exercise the reusable workflows with a fixture package.

## Calls I made (not discussed with the user)

- Config field names (`dir`, `registry`, `checkScript`, `serverJson`). (The array is the user's
  decision.)
- `"."` rejected explicitly rather than silently half-working.
- `server.json` checked, not generated.
- Version sync in `release.sh` + check in `build.ts --check` (moved out of subharness's scripts).
- `use-token` passed as an input rather than relying on `vars` inside the called workflow.
- No v0.3.0 re-publish smoke test; the next real release is the proof.
- Generated npm callers are never deleted by the generator (the `notify-marketplace.yml` precedent).
- Publish contents are the committed `dir`; no build at publish time.
- `serverJson` per registry entry, default `server.json` at the root (subharness unchanged).
- One caller file per job with a static generated matrix (not one caller per package), so every
  package's trusted publisher names the same `npm-publish.yml`.
