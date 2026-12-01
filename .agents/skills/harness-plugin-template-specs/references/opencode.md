# opencode (v2)

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01):
- https://opencode.ai/docs/build/plugins/ - plugin package format, exports subpaths, plugin id
- https://opencode.ai/docs/plugins/ - plugin directories, `plugins` config key, `opencode plugin add`
- https://opencode.ai/docs/skills/ - skill locations, `skills` config key, HTTP skill catalog
- https://github.com/anomalyco/opencode/issues/52300 - maintainer comment: local plugin directory resolution (`main` not read; `exports` needs `name`)
- https://github.com/anomalyco/opencode/issues/55084 - a Git-installed package with `exports` loads (server part active)

Only package/manifest/path facts are recorded here (no plugin API).

## Manifest
There is no opencode-specific manifest. A plugin is an npm-style package whose `package.json` has an `exports` map. Docs example fields: `"type": "module"`, `exports`, `files`, `dependencies` (`"@opencode/plugin": "latest"`).

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `exports["."]` | yes for a package | path | server part, e.g. `./src/index.ts`; `./server` is also accepted for the server part |
| `exports["./tui"]` | no | path | TUI part (a TUI-only package is listed in `cli.json`, not `opencode.json`) |
| `exports["./gui-experimental"]` | no | path | GUI part, e.g. `./dist/gui-experimental.cjs` |
| `exports["./rpc"]` | no | path | RPC part |
| `main` | not read for a local plugin directory; undocumented for installed packages | - | maintainer (issues/52300): in v2 a local directory resolves through `exports` only when its `package.json` also has a `name`, else root `server`/`index`; "`main` isn't read". Whether an npm/Git-installed package honours `main` without `exports` is not documented or confirmed [U] |

Local plugin directory WITHOUT `exports`: root files are used by name: `server` (else `index`), `tui`, `rpc`, each as `.ts`, `.tsx` or `.js`; `gui-experimental.cjs` (or `.js`). So a root `index.js` is the directory-form server entry.

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Project plugins (auto-loaded) | `.opencode/plugins/` : direct `.ts`/`.js` files and immediate plugin package directories (example `.opencode/plugins/example/index.ts`) | none | n/a |
| Global plugins (auto-loaded) | `~/.config/opencode/plugins/` | none | n/a |
| Skills, project | `.opencode/skills`, plus `.claude/skills`, `.agents/skills` (searched from cwd up to filesystem root) | none | n/a |
| Skills, global | `~/.config/opencode/skills`, plus `~/.claude/skills`, `~/.agents/skills` | none | n/a |
| Skills, explicit | entries of the `skills` array in `opencode.json(c)` | `skills` (config, not package.json) | combined across config files |

A `plugins/` folder beside a project-root `opencode.json(c)` is NOT auto-discovered.

## Other files
- Config: `opencode.json` / `opencode.jsonc`, `"$schema": "https://opencode.ai/config.json"`. Precedence low to high: `~/.config/opencode/opencode.jsonc`, `./opencode.jsonc`, `./.opencode/opencode.jsonc`. Arrays from several files are merged, not replaced. Relative plugin paths resolve from the config file containing them.
- Plugin list key: `"plugins"` array (the singular `"plugin"` is not mentioned on either page). Entries: `"opencode-acme-plugin"`, `"opencode-acme-plugin@1.2.0"`, `"@acme/opencode-plugin"`, `"./plugins/local"`, `"/abs/path"`, `"file:///..."`, or `{"package": "...", "options": {...}}`. Local paths must be directories; a single-file path is skipped.
- Install: `opencode plugin add <spec>` installs a global package plugin. Specs: npm name with version/tag/range; Git `github:acme/opencode-plugin`, `git+ssh://git@github.com/acme/opencode-plugin.git#main`, subdirectory `'github:acme/plugins#main::path:packages/opencode-plugin'`. Tarball and npm-alias targets are rejected. Also `list`, `check`, `update`, `remove`.
- The `opencode plugin add github:` form is documented only on /docs/plugins/, not on /docs/build/plugins/.
- HTTP skill catalog: base URL is added to the `skills` array (e.g. `"https://example.com/opencode/skills/"`). `index.json` at the base URL:
```json
{ "skills": [ { "name": "git-release", "version": "3", "files": ["git-release.md", "references/release-policy.md"] } ] }
```
  Each listed file is fetched from `<base-url>/<name>/<file>`. Paths must be safe, relative and same-origin. The entry must include `SKILL.md` or `<name>.md`. Increase `version` when files change so the cache refreshes. Relative local `skills` paths resolve from the working directory, not the config file.

## Rules and limits
- Plugin id: `id` in the server part's definition; a GUI-only package uses its package name, or the local directory name.
- No general plugin naming rule is documented.
- Skill id comes from the file path, not frontmatter `name`. Portable ids: lowercase kebab-case, 1-64 chars (not enforced in V2). `description` is needed for a skill to be advertised to the model. `license` and `compatibility` are accepted but not interpreted.
- Skills with `disable-model-invocation: true` or `metadata.opencode/autoinvoke: false` are hidden from the model's list.

## Open questions
- Whether an installed (npm/Git) package with `main` and no `exports` loads in v2. Checked: build-plugins and plugins docs (silent), issues/52300 (a local directory ignores `main`; a commenter says installed packages "do resolve `exports`"); one comment in issues/46551 claims `exports/main` for packages, unverified [U]. Safe choice: always ship `exports`.
- Answered (issues/52300, maintainer): for a local directory the root-file fallback (`server`, else `index`) applies when `package.json` has no `name` and `exports`; with both, `exports` wins.
- `opencode plugin add github:<owner>/<repo>` installs the repo as a package and loads its `exports` (a Git-installed package with `exports["."]` and `exports["./tui"]` was reported active in issues/55084), so `exports["."]` = `./.opencode/plugins/<name>.js` should resolve like any path. No source states this form explicitly and no install was run [U].
