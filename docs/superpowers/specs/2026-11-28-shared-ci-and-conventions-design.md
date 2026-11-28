# Shared CI and plugin-repo conventions: design

- Date: 2026-11-28
- Status: approved by the user, 2026-11-28 (after the builder check)
- Plans: `docs/superpowers/plans/2026-11-28-1-plugin-ci.md`, `2026-11-28-2-template.md`,
  `2026-11-28-3-adoption.md`
- Repos: `rjstone/plugin-ci` (new), `harness-plugin-template`, `docshelf-plugin`,
  `opencode-dev-plugin`, `github-ninja-plugin`, `custom-compaction-plugin`, `plugin-marketplace`,
  `agent-skills`
- Branch: `chore/shared-ci` in every existing repo (the user, 2026-11-28)

## Intent

The plugin repos share conventions and CI, but each holds its own copy, and the copies have
drifted. A fix found in one repo has to be repeated by hand in the others, and sometimes isn't.
The user wants:

1. the consistency problems found and fixed;
2. CI defined once and called from every repo, so a workflow fix is made in one place;
3. the template brought up to date, so the next plugin made from it starts out correct.

## Current state

| Finding | Detail |
|---|---|
| Identical workflow copies | `release.yml` and `notify-marketplace.yml` are byte-identical in all 5 plugin repos. `plugin-marketplace/docs/plugin-repo-release-workflow.yml` is a sixth copy with other comments. |
| `check.yml` variants | 5 variants. opencode-dev and docshelf are the template plus a Python test step (docshelf also adds Python counts to the tests badge). github-ninja and custom-compaction are hand-built with other steps; custom-compaction has no badges job. |
| `scripts/badges.sh` | 4 identical copies (template, docshelf, opencode-dev, github-ninja). |
| Plugin names | `github-ninja` and `custom-compaction` drop the `-plugin` suffix. `docshelf-plugin` and `opencode-dev-plugin` use the repo name, because the generator writes one `name` into every manifest and warns when it differs from the folder. |
| Generator drift | opencode-dev's `scripts/generate.ts` and `tests/build.test.ts` have the icon fix (copy the icon to `.claude-plugin/icon.png`, no `icon` key). The template and docshelf still write the `icon` key. |
| `AGENTS.md` drift | The template reference copied into docshelf and opencode-dev differs in the icon notes and the badges paragraph. |
| Tag without a release commit | opencode-dev has tags `v0.1.0` and `v0.1.1`, but its manifests say `0.1.0` and `CHANGELOG.md` starts with `[Unreleased]`. |
| Unpinned actions | `agent-skills` uses `@v4`, `@v5`, `@v7`. Every other repo pins actions to commit SHAs. |
| Small differences | `.gitignore` (the template lacks `__pycache__/` and `*.pyc`); README title (plugin name or repo name); whether the version badge links to the releases page; custom-compaction's `plugin.json` has no `license`, `homepage` or `repository`. |

Pinned tool versions already agree across the five plugin repos and the marketplace:
`actions/checkout` v7.0.1, `actions/setup-node` v7.1.0, `actions/create-github-app-token` v3.4.0,
`orhun/git-cliff-action` v4.9.1, `softprops/action-gh-release` v3.0.4,
`@anthropic-ai/claude-code@2.1.332`, `git-cliff@2.14.2`, `badge-maker@6.0.0`, Node 22.
`agent-skills` is the exception: floating tags, and `actions/checkout@v4` in `bandit.yml` where
its other workflows use `@v7`.

All repos are public, so a workflow in one can call a reusable workflow in another with no
access settings.

## Goals

- One place for each shared workflow, composite action and pinned third-party action.
- Each repo's own checks are one script, run the same way in CI and by hand.
- A plugin's name is its repo name minus `-plugin`, enforced by the generator, with the repo name
  forced only where a harness needs it.
- The template, docshelf and opencode-dev have the same generator, tests and reference docs, and
  CI says so when they stop matching.
- A release tag that doesn't match the manifest version fails loudly.

## Non-goals (this round)

- Moving github-ninja onto the template's generator. It stays hand-built.
- Automatic sync pull requests from the template to plugins made from it. This round only warns
  about drift.
- Generating `cliff.toml` from `plugin.config.json`. It still differs by one URL per repo.
- Moving `agent-skills` onto the shared workflows. Its workflows are not copies of anything; only
  its action pins change.
- Dependabot for action pins.
- Installing in real harnesses (the `[T]` items in `TODO.md`).

## Anti-goals

- Plugin-specific logic in the shared repo. If `plugin-ci` needs a switch per plugin, the design
  has failed.
- A CI change that weakens today's protections: read-only token for checks, no secrets to pull
  request code, `contents: write` only for the badges and release jobs.
- Breaking installs without saying so. The two renames change install ids and are released as
  breaking changes.

## Constraints

- Cloud sessions can't push tags or delete remote branches. Releases need the maintainer.
- A reusable workflow runs in the caller's context: the `github` context, checkout and token are
  the caller's. It can't read files from its own repo without checking that repo out, and a
  `uses: ./...` path inside it resolves in the caller's workspace.
- `GITHUB_TOKEN` permissions can only be lowered, never raised, by a called workflow. The caller's
  job must grant the most any nested job needs.
- A workflow-level `env` in the caller does not reach the called workflow. Values go through
  `with:` and `secrets:`.
- Secrets are passed by name through `secrets:`. `secrets: inherit` is documented only for callers
  in the same organization or enterprise, so it is not used.
- "Use this template" copies every file on the template's default branch. Anything in the template
  is inherited by each new plugin.
- Node 22.18 or later runs the generator's `.ts` files directly, but not from `node_modules`.
  The generator can't be consumed as an npm dependency without a build step.
- A marketplace entry's `name` must match the plugin's manifest `name` at the locked release.
  The marketplace can only rename an entry after a release that carries the new name is tagged.

## Approaches

### Where the shared CI lives

| Option | Trade-off |
|---|---|
| **New repo `rjstone/plugin-ci`** (picked) | Nothing is copied when a plugin is made from the template; the marketplace stays a catalog. One more repo. |
| `plugin-marketplace` | No new repo, and it already owns `update.yml`. Mixes catalog and CI code; the copy problem returns if it is published as a template. |
| `harness-plugin-template` | No new repo. Every plugin made from the template inherits dead copies of the shared files. |

### How `check` handles what differs between repos

| Option | Trade-off |
|---|---|
| A. Switches: one shared workflow, every difference an input | Thinnest callers. Each plugin's unique step (skill version bumps, pins, `claude plugin test`) becomes a switch in the shared file. |
| B. Building blocks: composite actions only | Most freedom. Triggers, permissions and the checkout and setup-node pins stay in five places. |
| **C. Shared pipeline plus one local script** (picked) | The shared workflow owns setup, validation, test counts and badges. Each repo's own checks are in `scripts/ci.sh`. The Actions page shows one step for the repo's checks instead of several. |

The user picked the new repo and approach C on 2026-11-28. C keeps plugin specifics out of the
shared repo and gives every repo one pre-commit command.

### Which ref callers use (Claude's call, not objected to)

Callers use `rjstone/plugin-ci/...@main`. A SHA pin would bring back the update in n places, and
tags can't be pushed from cloud sessions. The general rule (and the `github-actions-hardening`
skill) rates a branch ref as high risk because the upstream can change under you. Here the
upstream has the same owner and the same people with push rights as the callers, so the trust
boundary doesn't move. Mitigations: a `plugin-ci` branch can be tested whole before it reaches
`main`, including a run of the shared check against the template (section 1 says how);
third-party actions stay SHA-pinned inside `plugin-ci`; the maintainer can protect `plugin-ci`'s
`main` branch.

## Design

### 1. `rjstone/plugin-ci`

```
plugin-ci/
├── .github/workflows/
│   ├── check.yml               reusable: repo checks, Claude validation, test counts, badges
│   ├── release.yml             reusable: GitHub Release from git-cliff notes, version guard
│   ├── notify-marketplace.yml  reusable: start plugin-marketplace's update workflow
│   └── self-test.yml           this repo's own CI
├── actions/validate/           action.yml + validate.sh: `claude plugin validate` (and
│                               `plugin test`) at the pinned CLI version
├── scripts/
│   ├── count-tests.sh          passed and failed counts from a test log
│   └── badges.sh               render badge SVGs (the script four repos copy today)
├── tests/                      script tests with fixture logs and a fixture plugin (bash, no network)
├── AGENTS.md, CLAUDE.md, README.md, LICENSE
```

**How the shared workflows reach their scripts.** A called workflow can't read files from its own
repo, and it can't learn which ref it was called at. So each job that needs a script first
fetches `plugin-ci` into `$RUNNER_TEMP` at the ref named by a `ci-ref` input (default `main`) and
runs the scripts from there (`actions/validate/validate.sh`, `scripts/count-tests.sh`,
`scripts/badges.sh`). Nothing lands in the caller's workspace, so validation and the repo's own
checks see only the repo. The shared workflows call no sibling composite action.

That makes a `plugin-ci` branch testable as a whole: `self-test.yml` calls
`./.github/workflows/check.yml` (the branch's workflow) with `ci-ref` set to the commit under
test, so the workflow and its scripts come from the same commit. A caller that wants to try a
`plugin-ci` branch sets both `@<branch>` and `ci-ref: <branch>`.

The `validate` composite action exists for workflows that are not the shared ones and need the
same pinned validation as a step: github-ninja's `upstream-sync.yml` and the marketplace's
`update.yml`. It runs the same `validate.sh`.

Pins that now live only here: `actions/checkout`, `actions/setup-node`,
`actions/create-github-app-token`, `orhun/git-cliff-action`, `softprops/action-gh-release`,
`@anthropic-ai/claude-code`, `badge-maker`, the Node version.

### 2. Reusable `check.yml`

Trigger: `workflow_call`.

| Input | Default | Meaning |
|---|---|---|
| `plugin-path` | `.` | Folder that holds `.claude-plugin/plugin.json`. Used for the directory-profile validation, `plugin test`, and the version and license badges. |
| `validate-directory` | `true` | Run `claude plugin validate <plugin-path> --profile directory`. The marketplace sets `false`. |
| `plugin-tests` | `false` | Run `claude plugin test <plugin-path>` (custom-compaction). |
| `fetch-depth` | `1` | Checkout depth. github-ninja needs `0`. |
| `badges` | `true` | Render and push badges on pushes to the default branch. |
| `repository`, `ref` | the caller's | What to check out. Only `plugin-ci`'s self-test sets them. |
| `ci-ref` | `main` | The `plugin-ci` ref the scripts are fetched at (section 1). Checked against a plain ref pattern before use. |

Job `check` (`contents: read`):

1. Check out (`persist-credentials: false`), set up Node, fetch `plugin-ci`'s scripts.
2. Run `bash scripts/ci.sh` if it exists, with its output also written to a log. Environment:
   `CI_BASE_SHA` (the pull request base, else the commit before the push) and `CI_BADGES` (a file
   the script may append badge lines to).
3. `validate.sh`: `claude plugin validate .`, the directory profile, and `plugin test` when
   asked. The `plugin test` output goes to the same log, so its tests are counted too.
4. Template drift: if `scripts/template-drift.sh` exists, run it. It prints warnings and never
   fails the job (section 8).
5. `count-tests.sh` on the log (runs even when an earlier step failed).

Outputs: tests passed, tests failed, the extra badge lines.

Job `badges` (`contents: write`; needs `check`; runs even when `check` failed; only when
`badges` is true and the event is a push to the default branch; one run at a time): checks out,
reads `version` and `license` from `<plugin-path>/.claude-plugin/plugin.json`, and builds the
badge list: `check`, `tests` (left out when no test summary was found), `version`, `license`
(left out when the manifest has none), then the extra lines. `badges.sh` renders them, and the
job force-pushes them as the only commit of the `badges` branch, as today.

#### The `scripts/ci.sh` contract

- Lives at `scripts/ci.sh`; run from the repo root as `bash scripts/ci.sh`, in CI and by hand.
- Holds every check that is the repo's own: tests, generated-file freshness, type check, icon
  copies, skill version bumps, pins.
- Does not run `claude plugin validate`: the shared workflow does, at its pinned version. By
  hand, people run `claude plugin validate .` themselves (`CLAUDE.md` says so).
- Needs no secrets and gets none. It runs with a read-only token.
- Works with `CI_BASE_SHA` and `CI_BADGES` unset (a run by hand).
- Test counts come from the log. Three summary forms are recognised: node:test (`# pass N`,
  `# fail N`, as printed when the output is piped), unittest (`Ran N tests`, then `OK` or
  `FAILED (failures=F, errors=E, skipped=S)`), and `claude plugin test` (`N pass`, `N fail`).
  Every summary in the log is added up, and skipped tests count as neither passed nor failed
  (docshelf's current rule, now for everyone).
- Extra badges: append `name|label|message|color` lines to `$CI_BADGES` (docshelf's `python`
  badge, github-ninja's `skills` count).

### 3. Reusable `release.yml`

Trigger: `workflow_call`. Inputs: `plugin-path` (default `.`), `cliff-config` (default
`cliff.toml`). Needs `contents: write` from the caller.

Steps: full checkout; **version guard**: the tag without its `v` must equal `version` in
`<plugin-path>/.claude-plugin/plugin.json`, else the job fails with a message naming both; release
notes with git-cliff (`--latest --strip header`); publish the GitHub Release.

### 4. Reusable `notify-marketplace.yml`

Trigger: `workflow_call`. Inputs: `tag` (optional), `client-id` (required), `marketplace-owner`
(default `rjstone`), `marketplace-repo` (default `plugin-marketplace`). Secret: `private-key`.

Same steps as today: work out the tag (the pushed tag, else the input, else the latest release
tag), accept only a plain release tag, mint an App token for the marketplace repo, dispatch its
`update.yml`. It checks out nothing and runs no repo code.

### 5. Callers

Every plugin repo keeps three small files. The trigger, the permissions grant and the inputs are
all that stays per repo.

```yaml
# .github/workflows/check.yml
name: check
on: [push, pull_request]
permissions:
  contents: read
jobs:
  check:
    permissions:
      contents: write   # for the nested badges job; the nested check job lowers it to read
    uses: rjstone/plugin-ci/.github/workflows/check.yml@main
```

```yaml
# .github/workflows/release.yml
name: release
on:
  push:
    tags: ['v[0-9]+.[0-9]+.[0-9]+']
permissions: {}
jobs:
  release:
    permissions:
      contents: write
    uses: rjstone/plugin-ci/.github/workflows/release.yml@main
```

```yaml
# .github/workflows/notify-marketplace.yml
name: notify-marketplace
on:
  push:
    tags: ['v*.*.*', '[0-9]*.[0-9]*.[0-9]*']
  workflow_dispatch:
    inputs:
      tag:
        description: Release tag to report (empty = the latest vX.Y.Z tag)
        required: false
        type: string
permissions:
  contents: read
jobs:
  notify:
    uses: rjstone/plugin-ci/.github/workflows/notify-marketplace.yml@main
    with:
      tag: ${{ inputs.tag }}
      client-id: ${{ vars.MARKETPLACE_APP_CLIENT_ID }}
    secrets:
      private-key: ${{ secrets.MARKETPLACE_APP_PRIVATE_KEY }}
```

Per-repo inputs:

| Repo | `check` inputs | `release` inputs |
|---|---|---|
| template, docshelf, opencode-dev | none | none |
| github-ninja | `fetch-depth: 0` | none |
| custom-compaction | `plugin-path: claude-code/custom-compaction`, `plugin-tests: true` | `plugin-path: claude-code/custom-compaction` |
| plugin-marketplace | `validate-directory: false`, `badges: false` | (no release workflow) |

### 6. The naming rule

- `plugin.config.json` `name` is the plugin's name. Every manifest uses it except Gemini's.
- The repo name is the last path segment of `repository` (a trailing `.git` or `/` removed).
- If the repo name ends in `-plugin`, `name` must equal the repo name without that suffix. The
  generator reports anything else as an error.
- `gemini-extension.json` carries the repo name. Gemini's reference says "we expect this name to
  match the extension directory name", and a cloned or linked extension folder has the repo's
  name. Qwen converts the same file.
- With no `repository`, or a repo name that doesn't end in `-plugin` (the template itself), there
  is no constraint and Gemini's manifest carries `name`.
- The old warning (folder name differs from `name`) is replaced by this rule.

Results:

| Repo | `name` now | `name` after | Gemini name after |
|---|---|---|---|
| docshelf-plugin | `docshelf-plugin` | `docshelf` | `docshelf-plugin` |
| opencode-dev-plugin | `opencode-dev-plugin` | `opencode-dev` | `opencode-dev-plugin` |
| harness-plugin-template | `harness-plugin-template` | unchanged | unchanged |
| github-ninja-plugin, custom-compaction-plugin | already `github-ninja`, `custom-compaction` | unchanged | (no Gemini manifest) |

What changes for users of the two renamed plugins:

- Claude Code install ids: `docshelf@rjstone`, `opencode-dev@rjstone` (and `docshelf@docshelf`,
  `opencode-dev@opencode-dev` straight from the repos).
- Skill prefixes: `docshelf:docshelf`, `opencode-dev:opencode-api`, and so on. docshelf's MCP
  tools become `mcp__plugin_docshelf_docshelf__*`.
- An existing install under the old id stops getting updates and must be reinstalled under the
  new one. Both READMEs say so, and each rename is a `feat!:` commit.

Unchanged on purpose: repo names and URLs, and opencode-api's cache folder
(`$XDG_CACHE_HOME/opencode-dev-plugin/opencode-api/`), so existing caches keep working.

### 7. Template family: one generator again

- Port the icon change from opencode-dev to the template and docshelf: `generate.ts`,
  `build.test.ts`, and the matching `AGENTS.md` lines (layout tree, `icon` row, conflict 8).
- Add the naming rule (section 6) with tests, written test-first.
- `scripts/badges.sh` is deleted from all four repos (it lives in `plugin-ci`).
- `scripts/ci.sh` is added. In the template: `npm test`, `node scripts/build.ts --check`,
  `npm run typecheck`. docshelf and opencode-dev add `python3 -m unittest discover -s tests -v`.
- `.gitignore` gains `__pycache__/` and `*.pyc` in the template.
- `CLAUDE.md` (identical in the three): "before committing, run `bash scripts/ci.sh`,
  `claude plugin validate .` and `claude plugin validate . --profile directory`".

### 8. Drift warning

The template is the source for a list of files that plugins made from it must keep identical.

- `scripts/template-files.txt` lists them: the four generator modules, `tests/build.test.ts`,
  `tsconfig.json`, the three caller workflows, `CLAUDE.md`, `scripts/template-drift.sh`, the list
  itself, and `AGENTS.md` from a marker line to the end.
- `scripts/template-drift.sh` fetches the template's `main` (a shallow clone of a public repo, or
  a local path given as an argument) and compares each listed file. In CI it prints one
  `::warning` per differing file and exits 0. With `--apply` it copies the template's versions
  over the local ones: the way to pull in a template fix by hand.
- It does nothing in the template itself (it compares `repository` in `plugin.config.json` with
  the template's URL).
- A repo whose `check.yml` needs inputs (none in the family today) would differ from the
  template's and be warned about; that file would then leave the list.

`AGENTS.md` gets a marker comment. Everything below it is template reference and identical in the
three repos; everything above it is the repo's own (what the plugin is, its skills, its rules).
The paragraphs that differ today (docshelf's note on Python test counts, the icon notes) become
identical because the shared workflow now counts Python tests for everyone.

New plugins: "Making a plugin from the template" gains two steps: delete `docs/superpowers/`
(the template's own design history), and set `name` to the repo name minus `-plugin`.

### 9. Per-repo changes

| Repo | Changes |
|---|---|
| `plugin-ci` | Everything in section 1. |
| `harness-plugin-template` | Sections 5 to 8. `AGENTS.md`: layout tree, checks, badges, naming, shared CI. `README.md`, `TODO.md`. This design and the plan under `docs/superpowers/`. |
| `docshelf-plugin` | Rename to `docshelf` (`feat!:`), version `0.2.0`. Generator, tests and reference docs synced from the template. Callers and `scripts/ci.sh`. README: title, install ids, a note on the rename. `AGENTS.md`: the naming note of 2026-11-28 is replaced. |
| `opencode-dev-plugin` | Rename to `opencode-dev` (`feat!:`), version `0.2.0` (this also ends the `0.1.0` manifest under a `v0.1.1` tag). Otherwise as docshelf. |
| `github-ninja-plugin` | Callers. `scripts/ci.sh`: icon copy, `skills/index.json` freshness, skill version bumps against `CI_BASE_SHA`, script tests, pins, the `skills` badge line. With `CI_BASE_SHA` unset (a run by hand) the version check has nothing to compare and says so; `CI_BASE_SHA=origin/main bash scripts/ci.sh` runs it by hand. `upstream-sync.yml`: its copied check list becomes three steps: regenerate `skills/index.json` (as today; the sync script doesn't), `CI_BASE_SHA=HEAD bash scripts/ci.sh` (the changes are uncommitted there), then the `validate` action. README gains the `tests` badge. No plugin version bump (no behaviour change). |
| `custom-compaction-plugin` | Callers. `scripts/ci.sh`: icon copies. Badges turned on, README badge row; its `tests` badge counts the `claude plugin test` run. `plugin.json` gains `license`, `homepage`, `repository`. No version bump. |
| `plugin-marketplace` | `check.yml` becomes a caller with `scripts/ci.sh`. `update.yml` uses the `validate` action. `docs/plugin-repo-release-workflow.yml` becomes the caller from section 5. `AGENTS.md` updated. The docshelf and opencode-dev entries are held at their current tags, then renamed after the new releases are tagged (rollout steps 5 and 7). |
| `agent-skills` | Every action pinned to a commit SHA with the version in a comment, each SHA looked up. |

README conventions for plugin repos: the title is the plugin name; the badge row is `check`,
`tests`, `version` (linked to the releases page), `license`, then extras; install instructions
lead with the `rjstone` marketplace when the plugin is listed there. custom-compaction keeps its
repo-name title: that repo holds one folder per harness.

### 10. Security

- Triggers stay unprivileged: `push`, `pull_request`, tag pushes, `workflow_dispatch`, and the
  existing schedules. No `pull_request_target`, `workflow_run` or `issue_comment`.
- No `${{ }}` inside a `run:` block. Inputs and event values reach scripts through `env:`.
- `ci-ref` names first-party code to fetch and run, the same trust as the `@main` in `uses:`.
  It is passed through `env:` and must match a plain ref pattern. A pull request that changes it
  is changing its own workflow file, which it could do anyway, and a fork's run has a read-only
  token and no secrets.
- Pull request code (`scripts/ci.sh`, tests) runs with `contents: read`, no secrets, and no
  stored credentials.
- The caller's `check` job grants `contents: write` because the nested `badges` job needs it. The
  nested `check` job lowers its own token to read. A pull request from a fork gets a read-only
  token whatever the workflow asks for.
- The App private key goes only to `notify-marketplace`, which checks out nothing.
- The `badges` job runs only on pushes to the default branch. It runs `plugin-ci`'s script, reads
  two JSON fields, and treats badge lines as data: names are checked against `^[a-z0-9-]+$`, and
  label, message and color are passed as arguments, never evaluated.
- Third-party actions are pinned to SHAs with the version in a comment.
  `rjstone/plugin-ci@main` is the one branch ref (see "Which ref callers use").

### 11. Testing

- `plugin-ci`: actionlint on the workflows, shellcheck on the scripts, script tests for
  `count-tests.sh` (fixture logs: node:test, unittest pass, unittest fail with skips,
  `claude plugin test`, several summaries in one log, none) and `badges.sh` (bad names rejected).
  `self-test.yml` runs the `validate` action by local path on a fixture plugin, and calls the
  shared `check.yml` against `harness-plugin-template` with badges off and `ci-ref` set to the
  commit under test.
- Generator: the existing `node:test` suite plus new tests for the naming rule and the icon copy,
  the same in all three repos.
- Each repo: `bash scripts/ci.sh` and both `claude plugin validate` commands pass locally, then
  the `check` run on `chore/shared-ci` is green.
- Not testable before a real tag: the reusable `release.yml` end to end. `notify-marketplace` can
  be run by hand from the branch; that starts the marketplace's update job, which commits only
  when something changed.

### 12. Rollout

1. `plugin-ci`: build and test, committed straight to `main` (the user, 2026-11-28: the repo
   held only a `LICENSE`, and callers can then reference `@main` from the start).
2. Template: generator, naming rule, drift script, callers, docs. Its `check` run on
   `chore/shared-ci` is the first real use of the shared workflow. If a caller repo's Actions
   settings don't allow reusable workflows from `rjstone/plugin-ci`, this run shows it, and the
   maintainer changes the setting.
3. docshelf and opencode-dev: sync from the template, rename, callers. The last commit on each
   branch is `chore(release): v0.2.0` (version and `CHANGELOG.md`; the user, 2026-11-28).
4. github-ninja and custom-compaction: callers and `scripts/ci.sh`.
5. plugin-marketplace: CI changes, and both renamed plugins held at their current releases
   (`ref: 'v0.1.0'` for docshelf, `ref: 'v0.1.1'` for opencode-dev). agent-skills: pins.
6. Maintainer: merge the branches, the marketplace's first. Merge docshelf and opencode-dev by
   fast-forward or with a merge commit, not by squash or rebase: `CHANGELOG.md` links commits by
   id. Then tag each release commit `v0.2.0`. The tags start `notify-marketplace`, but the held
   entries don't move.
7. plugin-marketplace: one commit renames the two entries to `docshelf` and `opencode-dev` and
   removes the holds; its update job then locks the new names to `v0.2.0`. Who pushes it is
   settled then.
8. Maintainer: update anything of their own that names the old ids (environment setup scripts,
   `enabledPlugins` settings).

Why the hold: the marketplace's update job follows release tags and never reads a plugin's
manifest. Without the hold, tagging `v0.2.0` would lock the entry still named `docshelf-plugin`
to a release whose manifest says `docshelf`; renaming first would do the opposite. With it, the
catalog never lists a name its release doesn't carry.

## Claude's calls (not decided by the user; correct any of them)

- Callers use `@main` of `plugin-ci`, not a SHA or a tag.
- The shared workflows fetch their scripts at a `ci-ref` input instead of calling sibling
  composite actions at `@main` (added after the builder check: otherwise a `plugin-ci` branch
  would always be tested with `main`'s actions).
- The marketplace entries are held during the rename (rollout steps 5 to 7; added after the
  builder check).
- `claude plugin test` runs are counted for the `tests` badge.
- One reusable `check` workflow holds both the check and the badges job, so the caller grants
  `contents: write` to the call. The alternative (two reusable workflows, write granted only to
  the badges call) makes each caller about three times longer.
- Badge data (version, license) comes from `.claude-plugin/plugin.json` in every repo.
- A release whose tag differs from the manifest version fails instead of publishing.
- Drift is a warning, not a failure.
- `AGENTS.md` keeps the template reference in each repo, below a marker, instead of moving it to
  a separate file.
- custom-compaction gets badges and the three manifest fields.
- github-ninja's README gains a `tests` badge.
- The opencode-api cache folder keeps its old name.
- Versions: docshelf `0.2.0`, opencode-dev `0.2.0`; no bump for github-ninja or
  custom-compaction.
- `agent-skills` gets SHA pins on `chore/shared-ci` like the others, though its own notes send
  repo-level changes to `main`.

## Left to the builder

- The exact step order inside `check`, and whether validation still runs after `ci.sh` fails.
- Whether `count-tests.sh` also recognises node:test's spec reporter form, if it can appear in CI.
- How the scripts are fetched at `ci-ref` (a branch name or a commit id must both work) and the
  exact pattern `ci-ref` is checked against.
- Whether the badges push is inline in the workflow or a third script.
- How actionlint is installed at a pinned version in `self-test.yml`.
- Whether `ci.sh` scripts use log groups.
- The marker text in `AGENTS.md` and exactly where the repo-specific part ends.
- Whether `npm run update` drops the old lock entries on a marketplace rename, or they are removed
  by hand.
- Looking up the SHAs for `agent-skills`: `actions/setup-python`, `github/codeql-action`, and the
  v7 SHAs already used elsewhere for `actions/checkout` (a major bump for `bandit.yml`'s `@v4`)
  and `actions/setup-node`.

## Decided by the user

| Date | Decision |
|---|---|
| 2026-11-28 | The shared CI lives in a new repo, `rjstone/plugin-ci`. |
| 2026-11-28 | Work goes on `chore/shared-ci` in every existing repo. |
| 2026-11-28 | Approach C: shared pipeline plus `scripts/ci.sh`. |
| 2026-11-28 | `plugin-ci`'s initial content goes straight to its `main`. |
| 2026-11-28 | The `chore(release): v0.2.0` commits are the last commits on the docshelf and opencode-dev branches. |

## Builder check (2026-11-28)

A fresh reviewer read this document against the repos and found no factual errors. Its four
questions were settled as follows: scripts fetched at `ci-ref` (section 1); the marketplace hold
(section 12); `claude plugin test` counted (section 2); github-ninja's base commit outside a push
or pull request (section 9). It also asked for one look at each caller repo's Actions setting
for reusable workflows, which rollout step 2 covers.
