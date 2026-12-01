# harness-plugin-template: maintenance branch

This branch is not the template. The template is the
[`main`](https://github.com/rjstone/harness-plugin-template) branch; "Use this template" copies
only that one, so nothing here ends up in a new plugin repo.

| Path | What it is |
|---|---|
| `scripts/template-files.txt` | the files a plugin keeps identical to the template's `main` |
| `scripts/template-drift.sh` | reports (or, with `--apply`, fixes) drift between a plugin repo and the template |
| `tests/template-drift.test.ts` | the script's tests (`node --test tests/*.test.ts`, no network) |
| `docs/superpowers/` | the template family's specs and plans |
| `.agents/skills/harness-plugin-template-specs/` | agent skill: per-harness layout and manifest specs (one reference file per harness, with links to the full docs) for checking the template's generated files |
| `.github/workflows/maintenance.yml` | this branch's checks |

## How it is used

- **In CI.** A plugin's `check.yml` (generated from `ci.templateRepo` in its `plugin.config.json`)
  passes `template-repo: rjstone/harness-plugin-template` to the shared `plugin-check` workflow in
  [rjstone/plugin-marketplace](https://github.com/rjstone/plugin-marketplace), which fetches this
  branch and runs the script from the plugin's root. Each differing file is a
  warning; the run never fails for drift. In the template itself the same step checks that every
  listed path exists on `main`, and fails when one doesn't.
- **By hand, in a plugin repo**, to pull the template's versions in:

  ```sh
  d=$(mktemp -d) && git clone -q --depth 1 -b maintenance https://github.com/rjstone/harness-plugin-template "$d" && bash "$d/scripts/template-drift.sh" --apply
  ```

  Leave out `--apply` for a report. Review the diff and commit it.

## Changing things

- The list and the files it names are on different branches, so one pull request can't change
  both. Adding a shared file: add it on `main` first, then list it here. Removing one: take it
  off the list here first, then delete it on `main`. Either order mistake turns a check red
  (`maintenance.yml` here, `check.yml` on `main`), not a plugin repo's.
- Plugin repos run this branch's script at its newest commit, so it must always work. Change the
  script test-first, and keep report mode exiting 0 in a plugin repo.
- No em dashes; conventional commits; commit straight to this branch.
