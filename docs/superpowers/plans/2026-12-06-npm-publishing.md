# npm publishing and MCP Registry Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move subharness's npm publish and MCP Registry workflows into the shared CI and the template, driven by an `npm` array in `plugin.config.json`, then migrate subharness onto them.

**Architecture:** Three repos, in order. `rjstone/plugin-marketplace` gets two reusable workflows (`plugin-npm-publish.yml`, `plugin-mcp-registry.yml`), testable bash scripts and the shared README script, plus a release gate and an npm dispatch in `plugin-release.yml`. `rjstone/harness-plugin-template` gets the config type, a new `scripts/npm.ts` (callers, `--check` rules, version sync) and docs. `rjstone/subharness-plugin` swaps its hand-written files for the generated ones.

**Tech Stack:** GitHub Actions (reusable workflows, OIDC), bash (shellcheck-clean), Node 22 TypeScript with erasable syntax only, `node:test`, npm 11 staged publishing, `mcp-publisher` v1.8.21.

**Spec:** `docs/superpowers/specs/2026-12-06-npm-publishing-design.md` (template repo, `maintenance` branch). Read it first; this plan does not repeat its reasons.

## Global Constraints

- Caller file names are fixed: `npm-publish.yml` (npm trusted publisher), `mcp-registry.yml`. GitHub environment name `npm`. Never generate `npm-relay.yml`.
- `NPM_TOKEN` is read only inside the reusable publish job (environment secret); `id-token: write` only on publish and registry-publish jobs; `verify` and registry `check` jobs hold no credentials.
- Pinned values, copied from subharness: npm `11.21.3`, `mcp-publisher` `v1.8.21` (cosign-verified, identity `https://github.com/modelcontextprotocol/registry/.github/workflows/release.yml@refs/tags/<version>`), Node 24 in the npm jobs, schedule `17 */6 * * *`, actions at the SHAs subharness uses today (checkout `3d3c42e5aac5ba805825da76410c181273ba90b1` v7.0.1, setup-node `949feb2413d6458794dcd2491c4babbbce0c15c1` v7.1.0, cosign-installer `6f9f17788090df1f26f669e9d70d6ae9567deba6` v4.1.2).
- Marketplace rules (its AGENTS.md): no `${{ }}` inside `run:`; top-level `permissions:` in every workflow; `persist-credentials: false` on every checkout; the "Fetch shared CI scripts" step byte-identical everywhere; scripts start `#!/usr/bin/env bash` + `set -euo pipefail` and pass shellcheck; test-first; no plugin-specific logic; no em dashes.
- Template rules: erasable TypeScript only; generated files carry the "Generated from plugin.config.json ... don't edit by hand" header; npm callers stay out of `FIXED_OUTPUTS`/`ownedOnDisk()` (never deleted).
- PR-only: one branch `feat/npm-publishing` per repo, one PR each; the user merges. Never approve or merge. Before every push in a plugin repo: `bash scripts/ci.sh && claude plugin validate . && claude plugin validate . --profile directory` (subharness adds `node mcp/scripts/bundle.mjs --check`). Before every marketplace push: `bash ci/tests/run.sh && shellcheck ci/scripts/*.sh ci/actions/validate/*.sh ci/tests/*.sh && actionlint && bash scripts/ci.sh`.
- Commit messages end with the session's attribution lines; no model names in commits.

## Review Focus

1. **A release publishing twice.** If `npm-relay.yml` survives in subharness next to the new dispatch, one release starts two `npm-publish.yml` runs. Expected: Task 9 deletes it in the same commit, and a check proves no relay file remains.
2. **A package folder without a readable `package.json`.** Expected: generator error naming `<dir>/package.json`, not a crash or a caller with an empty package name (Task 6 test).
3. **Hostile or odd registry values** (pre-release npm `latest`, a version containing a newline, a registry pre-release of the same core). Expected: PR #9 behavior unchanged: notice and no publish; value not printed; `0.3.0` publishes over `0.3.0-rc1` (Task 3 tests).
4. **Release gate in a repo with no `scripts/ci.sh`, or with `CI_BASE_SHA` set in the runner env.** Expected: notice and continue; `ci.sh` always sees `CI_BASE_SHA` and `CI_BADGES` unset (Task 4 tests).
5. **A stray or mismatched tag dispatched by hand.** Expected: `verify` refuses a branch ref, a tag off the default branch, a tag not on a `chore(release): vX.Y.Z` commit, and a tag whose version differs from `<dir>/package.json` (Task 2 tests).

---

## Part A: `rjstone/plugin-marketplace` (branch `feat/npm-publishing`)

Read `ci/README.md`, `ci/tests/lib.sh`, `ci/tests/test-release.sh` and `.github/workflows/plugin-release.yml` first.

### Task 1: Shared npm README script

**Files:**
- Create: `ci/scripts/npm-readme.mjs`
- Test: `tests/npm-readme.test.ts` (node:test, run by `npm test`)

**Interfaces:**
- Produces: `export function rewriteLinks(markdown: string, repoUrl: string, tag: string): string`; CLI `node ci/scripts/npm-readme.mjs <repo-url> <repo-root> <package-dir> <tag>` reads `<repo-root>/README.md`, writes `<repo-root>/<package-dir>/README.md`, exit 2 on bad usage. Used by Task 2.

- [ ] **Step 1: Port the tests.** Copy subharness's `mcp/test/npm-readme.test.ts` cases, passing `repoUrl` explicitly (`https://github.com/o/r`). Add: `CLI writes <package-dir>/README.md from the root README` (temp dir, assert file content has `https://github.com/o/r/blob/v1.2.3/REFERENCE.md`); `CLI rejects a tag that is not vX.Y.Z` (exit 2); `CLI rejects package-dir "." or one containing ".."` (exit 2: a root package already has its README).
- [ ] **Step 2:** `npm test` - expect FAIL (module missing).
- [ ] **Step 3:** Port `subharness-plugin/mcp/scripts/npm-readme.mjs` with the repo URL as a parameter and the paths from argv. `repo-url` must match `^https://github\.com/[\w.-]+/[\w.-]+$`.
- [ ] **Step 4:** `npm test` - expect PASS.
- [ ] **Step 5:** Commit `feat(ci): shared npm README script`.

### Task 2: `plugin-npm-publish.yml`

**Files:**
- Create: `ci/scripts/npm-verify.sh`, `.github/workflows/plugin-npm-publish.yml`
- Modify: `ci/tests/test-workflows.sh` (fetch-step file list and count), `scripts/ci-refs.ts` (file list), `tests/ci-refs.test.ts` if it lists files, `ci/README.md`
- Test: `ci/tests/test-npm-verify.sh`

**Interfaces:**
- Consumes: Task 1 CLI.
- Produces: `npm-verify.sh PACKAGE_DIR`, env `REF_TYPE`, `REF_NAME`, `DEFAULT_BRANCH`; run in a full-history checkout; exit 1 with `::error::` on failure. Workflow inputs: `package-dir` (string, required), `check-script` (string, default `''`), `npm-version` (string, default `11.21.3`), `use-token` (boolean, default false).

- [ ] **Step 1: Tests** in `test-npm-verify.sh` (throwaway repo with a bare `origin`, `main` default): `branch ref is refused`; `non-semver tag is refused`; `tag not on a chore(release) commit is refused`; `release commit not in origin/main history is refused`; `tag != <dir>/package.json version is refused`; `release tag on main with matching version passes` (prints `vX.Y.Z: release commit on main`).
- [ ] **Step 2:** `bash ci/tests/run.sh` - expect the new cases to FAIL.
- [ ] **Step 3:** Implement `npm-verify.sh` from subharness `npm-publish.yml` verify steps 1-3 (same messages, path from `PACKAGE_DIR`).
- [ ] **Step 4:** `bash ci/tests/run.sh` - expect PASS.
- [ ] **Step 5: Workflow.** `on: workflow_call`, top-level `permissions: {}`, concurrency `npm-publish-${{ github.ref }}-${{ inputs.package-dir }}`, no cancel. Job `verify` (contents: read): checkout `fetch-depth: 0`, the shared fetch step, `npm-verify.sh`, setup-node 24, in `package-dir`: `npm ci --ignore-scripts --no-audit --no-fund`, `npm run <check-script>` only if non-empty, copy `LICENSE`, `npm-readme.mjs`, `npm pack --dry-run`. Job `publish` (needs verify; `environment: npm`; contents: read, id-token: write): checkout, fetch step, setup-node, install npm `<npm-version>`, LICENSE + README, then `npm stage publish --access public --ignore-scripts` either via OIDC (`!inputs.use-token`) or via the `$RUNNER_TEMP/npmrc` token file (`inputs.use-token`, `secrets.NPM_TOKEN`), exactly as subharness does. Inputs reach `run:` through `env:` only.
- [ ] **Step 6:** Add the file to the `test-workflows.sh` loop and update the expected fetch-step count; add it to `ci-refs.ts`'s list. `bash ci/tests/run.sh && npm test && actionlint && shellcheck ci/scripts/*.sh ci/tests/*.sh` - expect PASS.
- [ ] **Step 7:** `ci/README.md`: caller example (the one Task 6 generates), inputs, one-time setup (environment `npm`, 2-minute wait, tag rule `v*.*.*`, `USE_TOKEN=1` + `NPM_TOKEN` for a package's first publish, then trusted publisher `npm-publish.yml` + `npm`, then remove the token).
- [ ] **Step 8:** Commit `feat(ci): reusable npm publish workflow`.

### Task 3: `plugin-mcp-registry.yml`

**Files:**
- Create: `ci/scripts/mcp-registry-check.sh`, `ci/scripts/mcp-registry-prepare.sh`, `.github/workflows/plugin-mcp-registry.yml`
- Modify: `ci/tests/test-workflows.sh`, `scripts/ci-refs.ts`, `ci/README.md`
- Test: `ci/tests/test-mcp-registry.sh` (puts a fake `curl` first on `PATH` that serves fixture files)

**Interfaces:**
- Produces: `mcp-registry-check.sh` (env `MCP_NAME`, `NPM_PACKAGE`, `GITHUB_OUTPUT`, `RUNNER_TEMP`; writes `publish=true|false`, `version=`); `mcp-registry-prepare.sh` (env `EXPECTED_VERSION`, `MCP_NAME`, `PACKAGE_DIR`, `SERVER_JSON`; sets `.version` and `.packages[].version` in `SERVER_JSON` after the checks). Workflow inputs `mcp-name`, `npm-package`, `package-dir` (required), `server-json` (default `server.json`), `publisher-version` (default `v1.8.21`).

- [ ] **Step 1: Tests**, one per branch of subharness's `check` step: `in sync`; `registry 404 publishes`; `npm newer publishes`; `npm pre-release latest: notice, no publish`; `mcpName mismatch: notice, no publish, odd value not shown`; `npm version with a newline: error, value not shown`; `registry 0.3.0-rc1 vs npm 0.3.0 publishes`; `registry HTTP 500 fails`. Prepare: `version mismatch fails`; `mcpName or server name mismatch fails`; `sets every version in SERVER_JSON`.
- [ ] **Step 2:** `bash ci/tests/run.sh` - expect FAIL.
- [ ] **Step 3:** Move the two `run:` bodies from subharness `mcp-registry.yml` into the scripts verbatim, replacing literals with the env inputs.
- [ ] **Step 4:** `bash ci/tests/run.sh` - expect PASS.
- [ ] **Step 5: Workflow.** Same two jobs as subharness (`check` with `permissions: {}` plus the fetch step; `publish` with contents: read, id-token: write, checkout of tag `v<version>`, cosign, verified `mcp-publisher`, `mcp-registry-prepare.sh`, `./mcp-publisher validate <server-json>`, `login github-oidc`, `./mcp-publisher publish "$SERVER_JSON"`). Concurrency `mcp-registry-${{ inputs.mcp-name }}`. Both commands take the file as their first argument, so no copy step (checked 2026-12-06 in v1.8.21: usage `mcp-publisher publish [server.json]`, `cmd/publisher/main.go:136`; `commands/publish.go:18-20` and `commands/validate.go:117-133` read the first non-flag argument as the file, default `server.json`). The input reaches both calls through `env: SERVER_JSON`.
- [ ] **Step 6:** Lists and counts as in Task 2 Step 6. Structural case in `test-workflows.sh`: `registry publish passes "$SERVER_JSON" to both validate and publish`. Same commands - expect PASS.
- [ ] **Step 7:** `ci/README.md`: caller example and inputs.
- [ ] **Step 8:** Commit `feat(ci): reusable MCP Registry workflow`.

### Task 4: Release gate, npm dispatch, start-check comment

**Files:**
- Create: `ci/scripts/release-gate.sh`
- Modify: `.github/workflows/plugin-release.yml`, `ci/tests/test-workflows.sh`, `ci/README.md`
- Test: `ci/tests/test-release.sh` (new cases)

**Interfaces:**
- Produces: `release-gate.sh` (no args, run in the plugin checkout). `plugin-release.yml` input `npm-publish` (boolean, default false). Consumed by Task 6.

- [ ] **Step 1: Tests:** `gate runs scripts/ci.sh and passes`; `gate fails when ci.sh fails`; `gate prints a notice and passes without scripts/ci.sh`; `ci.sh sees CI_BASE_SHA and CI_BADGES unset` (export both before calling the gate; fixture `ci.sh` echoes them). Structural (`test-workflows.sh`): `plan runs release-gate.sh after Prepare the release commit`; `start-npm-publish needs publish and has only actions: write`; `start-check comment starts with "start-check, for the status and badges:"`.
- [ ] **Step 2:** run - expect FAIL.
- [ ] **Step 3:** `release-gate.sh`: `env -u CI_BASE_SHA -u CI_BADGES bash scripts/ci.sh` when the file exists, else `::notice::no scripts/ci.sh in this repo: no release gate`.
- [ ] **Step 4: Workflow:** in `plan`, step `Release gate (scripts/ci.sh)` after the prepare step, `if: steps.plan.outputs.mode != 'none'`. New job `start-npm-publish`: `needs: [plan, publish]`, `if: always() && needs.publish.result == 'success' && inputs.npm-publish`, `permissions: {actions: write}`, timeout 5, one step `gh api -X POST "repos/$REPO/actions/workflows/npm-publish.yml/dispatches" -f "ref=refs/tags/$TAG"` with a `::warning::` (release not affected; run npm-publish.yml on the tag by hand) on failure. Replace the comment above `start-check` with: `# start-check, for the status and badges: a manual run's release commit is pushed with GITHUB_TOKEN, which starts no workflow, so the caller's check.yml would never run on it and main's newest commit would show no status and stale badges. A workflow_dispatch is the exception. Not a gate: the gate is "Release gate" in plan.` Update the header comment (publishing now ends with the optional npm dispatch).
- [ ] **Step 5:** All marketplace commands from Global Constraints - expect PASS.
- [ ] **Step 6:** `ci/README.md`: the gate (ci.sh must pass in plan: read-only, no secrets, Node 22, 15 minutes) and `npm-publish`.
- [ ] **Step 7:** Commit `feat(ci): release gate and npm-publish dispatch`. Push the branch, open the PR (body: what changed, how tested, that callers use `@main` so merging reaches every plugin), subscribe, fix CI. The user merges. Then `git pull` main and re-read the `ci-self-test` and `check` runs on main.

## Part B: `rjstone/harness-plugin-template` (branch `feat/npm-publishing` from `main`, after Part A is merged)

### Task 5: Config type and validation

**Files:**
- Modify: `scripts/types.ts`
- Test: `.tests/build.test.ts`

**Interfaces:**
- Produces: `export interface NpmPackage { dir: string; registry?: string; checkScript?: string; serverJson?: string }`; `Config.npm?: NpmPackage[]`; `export function serverJsonOf(p: NpmPackage): string` (default `server.json`). Validation inside `validateConfig`.

- [ ] **Step 1: Tests:** `npm must be a non-empty array`; `npm[].dir is required, relative, without ".." and not "."` (message for `"."`: `npm[0].dir "." (the root-package role) is not supported yet`); `npm[].registry must look like io.github.<owner>/<name>` (pattern `^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$`); `checkScript must be a non-empty string`; `serverJson only with registry, relative .json path`; `repeated dir, registry or serverJson (after the default) is an error` (two registry entries without `serverJson` must fail); `a valid two-entry array passes`.
- [ ] **Step 2:** `npm test` - expect FAIL.
- [ ] **Step 3:** Implement in `types.ts` next to the `ci` checks.
- [ ] **Step 4:** `npm test` - expect PASS. `npm run typecheck` - PASS.
- [ ] **Step 5:** Commit `feat: npm config block`.

### Task 6: npm callers and release input

**Files:**
- Create: `scripts/npm.ts`
- Modify: `scripts/generate.ts` (call into `npm.ts` from `plan`; `RELEASE_CALLER` gets an `@@NPM@@` placeholder)
- Test: `.tests/build.test.ts`

**Interfaces:**
- Consumes: Task 5 types; Part A input names.
- Produces: `export function npmPackageName(root: string, p: NpmPackage, errors: string[]): string | undefined` (reads `<dir>/package.json` `name`; error `npm: <dir>/package.json is missing or has no name`); `export function npmCallers(root: string, c: Config, errors: string[]): Map<string, string>` (also errors on a repeated package name).

Generated `npm-publish.yml` for subharness (the shape the tests pin; one `include` item per entry, `check-script` line only when set):

```yaml
# Publishes this plugin's npm packages, staged for the maintainer's 2FA approval. Started by
# release.yml on a vX.Y.Z tag, or by hand (Run workflow on the tag).
# Generated from plugin.config.json by scripts/build.ts; don't edit by hand. The steps live in the
# CI repo named by `ci.repo` (reusable workflow, called at `ci.ref`); see AGENTS.md.
name: npm-publish
on: workflow_dispatch
permissions: {}
jobs:
  publish:
    strategy:
      fail-fast: false
      matrix:
        include:
          - package-dir: mcp
            check-script: bundle:check
    permissions:
      contents: read
      id-token: write   # npm trusted publishing (OIDC)
    uses: rjstone/plugin-marketplace/.github/workflows/plugin-npm-publish.yml@main
    with:
      package-dir: ${{ matrix.package-dir }}
      check-script: ${{ matrix.check-script }}
      use-token: ${{ vars.USE_TOKEN == '1' }}
```

`mcp-registry.yml` follows the same pattern (`on: schedule` + `workflow_dispatch`, matrix items `mcp-name`, `npm-package`, `package-dir`, `server-json`, permissions contents: read, id-token: write).

- [ ] **Step 1: Tests:** `no npm block writes no npm callers and release.yml has no npm-publish line`; `one entry writes npm-publish.yml as above` (string-compare the generated file against the expected text); `registry entries write mcp-registry.yml with one item each, others none`; `release.yml passes npm-publish: true when npm is set`; `missing <dir>/package.json is an error naming it`; `two dirs with the same package name is an error`; `removing npm leaves existing callers on disk and --check reports no leftover`; `no npm-relay.yml is ever written`.
- [ ] **Step 2:** `npm test` - expect FAIL.
- [ ] **Step 3:** Implement `npm.ts` (templates as `String.raw` with the `@@TICK@@`/`@@EXPR@@` convention of `generate.ts`) and wire it into `plan` beside `ciCallers`.
- [ ] **Step 4:** `npm test`, `npm run typecheck`, `node scripts/build.ts --check` - expect PASS (the template has no `npm` block, so its generated files do not change).
- [ ] **Step 5:** Commit `feat: generate npm-publish and mcp-registry callers`.

### Task 7: `--check` rules and version sync

**Files:**
- Modify: `scripts/npm.ts`, `scripts/build.ts`, `scripts/release.sh`
- Test: `.tests/build.test.ts`

**Interfaces:**
- Produces: `export function npmProblems(root: string, c: Config): string[]` (each message ends with `: run node scripts/npm.ts sync <config version>` where a sync fixes it); `export function syncNpmVersions(root: string, c: Config, version: string): void`; CLI `node scripts/npm.ts sync X.Y.Z` (exit 2 on a bad version).

- [ ] **Step 1: Tests** (fixture with `mcp/package.json` and a `server.json`): `npmProblems is empty when everything matches`; one test per rule from the spec ("Version sync and checks"): package version, `mcpName`, missing `serverJson` file, `server.json` name, any `server.json` version, `packages[0].identifier`, `repository.subfolder`; `syncNpmVersions sets the package version (and lockfile, via npm version) and every server.json version`; `write mode does not fail on a version mismatch` (run `plan` + `write` on a mismatched fixture: no errors).
- [ ] **Step 2:** `npm test` - expect FAIL.
- [ ] **Step 3:** Implement. `syncNpmVersions` runs `npm version <v> --no-git-tag-version --allow-same-version` with `execFileSync` in `<dir>` and rewrites each registry entry's `serverJson`. `build.ts`: under `--check` only, print `npmProblems` as errors and exit 1. `release.sh`: after `node scripts/build.ts`, before `release-extra.sh`: `node scripts/npm.ts sync "$version"` when `plugin.config.json` has `npm` (let `npm.ts` decide: it exits 0 doing nothing without an `npm` block, so call it unconditionally).
- [ ] **Step 4:** `npm test`, `npm run typecheck`, `bash scripts/ci.sh` - expect PASS.
- [ ] **Step 5:** Commit `feat: npm version checks and release sync`.

### Task 8: Template docs and the shared-file list

**Files:**
- Modify: `AGENTS.md` (template-reference part), `DESIGN.md`, `README.md` (one line and a link)
- Later, on `maintenance`: `scripts/template-files.txt` (add `scripts/npm.ts`)

- [ ] **Step 1:** AGENTS.md: new section "npm packages and the MCP Registry": the config array and its rules, the generated callers (never deleted; delete by hand when an entry goes), the publish contract (committed `dir`, `checkScript` proves it, no build at publish), `serverJson`, the one-time npm setup (as in Task 2 Step 7), the 2FA approval of each staged release, the release gate (`ci.sh` must pass in `plan`). Add `scripts/npm.ts` to the Layout tree and the Generator modules line; add `npm` to the `plugin.config.json` table. DESIGN.md and README: one line each.
- [ ] **Step 2:** `bash scripts/ci.sh && claude plugin validate . && claude plugin validate . --profile directory` - expect PASS.
- [ ] **Step 3:** Commit `docs: npm packages and the MCP Registry`. Push, open the PR (template's own PR template if any), subscribe, fix CI. The user merges.
- [ ] **Step 4:** After the merge, on `maintenance`: add `scripts/npm.ts` to `scripts/template-files.txt`; `node --test tests/*.test.ts`; commit `chore(drift): list scripts/npm.ts` and push (that branch takes direct commits).

## Part C: `rjstone/subharness-plugin` (branch `feat/npm-publishing`, after Part B is merged)

### Task 9: Migrate subharness

**Files:**
- Modify: `plugin.config.json` (add `"npm": [{"dir": "mcp", "registry": "io.github.rjstone/subharness", "checkScript": "bundle:check"}]`), template-shared files via the drift script, `scripts/ci.sh` (drop the two version checks, lines 13-25), `scripts/release-extra.sh` (drop the `server.json` and `npm version` lines and their comment; keep `npm ci` + bundle), `AGENTS.md` (plugin part: point at the template section), `TODO.md` if it mentions the relay
- Delete: `.github/workflows/npm-relay.yml`, `mcp/scripts/npm-readme.mjs`, `mcp/scripts/npm-readme.d.mts`, `mcp/test/npm-readme.test.ts`
- Regenerated: `.github/workflows/npm-publish.yml`, `.github/workflows/mcp-registry.yml`, `.github/workflows/release.yml`

- [ ] **Step 1:** Apply the template: `d=$(mktemp -d) && git clone -q --depth 1 -b maintenance https://github.com/rjstone/harness-plugin-template "$d" && bash "$d/scripts/template-drift.sh" --apply`; review the diff (only template changes).
- [ ] **Step 2:** Add the `npm` block; delete the four files; `node scripts/build.ts`. Expect `npm-publish.yml` and `mcp-registry.yml` overwritten with generated callers and `release.yml` gaining `npm-publish: true`.
- [ ] **Step 3:** Trim `ci.sh` and `release-extra.sh` as listed. `grep -rn "npm-relay\|npm-readme" --exclude-dir=node_modules .` - expect no hits outside CHANGELOG.md.
- [ ] **Step 4:** Prove sync: `bash scripts/release.sh 0.3.1` in a scratch copy of the repo (not this branch), then `node scripts/build.ts --check` there - expect clean, `mcp/package.json` and `server.json` at 0.3.1.
- [ ] **Step 5:** `bash scripts/ci.sh && node mcp/scripts/bundle.mjs --check && claude plugin validate . && claude plugin validate . --profile directory` - expect PASS. Time `bash scripts/ci.sh` and report it (the release gate's 15-minute budget).
- [ ] **Step 6:** Commit `ci: shared npm publish and MCP Registry workflows`. Push, open the PR (note: npm trusted publisher and environment unchanged; first real proof is the next release), subscribe, fix CI. The user merges.

### Task 10: Post-merge check

- [ ] **Step 1:** With the user's go-ahead: `gh api -X POST repos/rjstone/subharness-plugin/actions/workflows/mcp-registry.yml/dispatches -f ref=main`; expect the `check` job to report `in sync` for 0.3.0 and `publish` skipped.
- [ ] **Step 2:** Do not re-publish v0.3.0. Tell the user the next release (when they ask) is the OIDC proof, and that an ENEEDAUTH there means re-check the trusted publisher, then re-run `npm-publish.yml` on the tag.
- [ ] **Step 3:** Archive the plan's working copy per the template's conventions (this file stays under `docs/superpowers/plans/` on `maintenance`); update the handoff in `rjstone/claude` to "done".
