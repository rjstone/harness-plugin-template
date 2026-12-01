# Cline (plugins)

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01):
- https://docs.cline.bot/customization/plugins - install, manifest, directories (read via a scraper)
- https://docs.cline.bot/sdk/plugins - SDK plugin overview
- https://github.com/cline/cline/blob/main/sdk/.cline/skills/plugin.md - Cline's own plugin authoring guide: complete capability list
- https://docs.cline.bot/customization/skills - skill locations
- https://github.com/cline/marketplace - central catalog, added to by PR

Applies to Cline SDK, CLI and Kanban only; NOT the VS Code or JetBrains extensions.

## Manifest
`package.json` of the repo or npm package, with a `cline` field. Docs say it "should" include it; it is not strictly required.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `cline.plugins` | recommended | array | each item is an object `{ "paths": [...], "capabilities": [...] }` or a plain string path |
| `cline.plugins[].paths` | in object form | string[] | each points to a `.ts` or `.js` file exporting an `AgentPlugin` (default or named export) |
| `cline.plugins[].capabilities` | no | string[] | complete list (sdk/.cline/skills/plugin.md): `tools`, `commands`, `rules`, `messageBuilders`, `providers`, `automationEvents`, `hooks`. A plugin's runtime `manifest.capabilities` must be non-empty and match what it registers |

```json
{ "name": "my-cline-plugin", "version": "1.0.0",
  "cline": { "plugins": [ { "paths": ["./index.ts"], "capabilities": ["tools", "hooks"] } ] } }
```
If `cline.plugins` is absent the installer auto-discovers: standard entry points first, then a recursive scan for `.ts`/`.js` (skipping `node_modules` and `.git`).

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Plugin entry files | none fixed (auto-discovery fallback) | `cline.plugins[].paths` | explicit paths used when present |
| Global plugin store | `~/.cline/plugins/` (managed installs in `_installed/{npm,git,remote,local}/`) | - | - |
| Project plugins | `.cline/plugins/` | - | - |

Skills: a plugin has no skill capability (the list above has none). Cline loads Agent Skills (`SKILL.md`, `name` = directory name, kebab-case, `description` at most 1024 chars) separately from: project `.cline/skills/` (recommended), `.clinerules/skills/`, `.claude/skills/`; global `~/.cline/skills/` (docs.cline.bot/customization/skills). So a repo-root `skills/` folder is not discovered by Cline.

## Other files
- Install: `cline plugin install <source>`; sources: file URL (single `.ts`/`.js`, `https://` only; GitHub blob and raw URLs ok), git repo (`https://github.com/owner/repo.git` or `git@github.com:owner/repo.git`, optional `@ref` suffix such as `@v1.2.0`), npm (`npm:@scope/pkg` or `--npm pkg`), local path (file or directory with package.json; copied into the store).
- Flags: `--force`, `--json`, `--cwd <path>` (installs to `<path>/.cline/plugins`).
- Git install clones, installs production dependencies, registers entry files.
- Host-provided deps: `@cline/sdk`, `@cline/core`, `@cline/agents`, `@cline/llms`, `@cline/shared`. The installer strips `@cline/*` from dependencies; declare them as optional `peerDependencies` (`"*"` plus `peerDependenciesMeta.<pkg>.optional: true`).
- Verify with `cline config` (plugin tab).
- Central catalog: github.com/cline/marketplace ("curated catalog of primitives for Cline: plugins, skills, and MCP servers"), added to by PR as `registry/<plugins|skills|mcps>/<slug>/entry.json` (README); published as https://cline.github.io/marketplace/catalog.json. Each entry carries the `cline plugin install` one-liner.

## Rules and limits
- No name rule or length limit documented.
- Remote plugin file URLs must be https.

## Open questions
- Answered: see the `capabilities` row.
- Whether a `cline` manifest is also read from a monorepo subfolder [U].
