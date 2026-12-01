# Cursor

Full docs (checked 2026-12-01):
- https://cursor.com/docs/reference/plugins - plugin manifest, component discovery, MCP, logos, marketplace manifest. NOTE: WebFetch could not reach cursor.com (blocked); the page was read through a Firecrawl scrape, whose content is branded "Grok Build" (served from docs.grok.com, "Last updated: November 23, 2026") and calls the format "Grok Build Plugins" with the same `.cursor-plugin/plugin.json` paths and `cursor://` / `~/.cursor/` names. Treat as the current Cursor reference but re-check if the rebrand matters [U].
- https://cursor.com/docs/plugins - install, team marketplaces, local testing.
- https://github.com/cursor/plugin-template - official template (not fetched; no GitHub access to it in this session) [U].

## Manifest
Two formats, identified by manifest location:

| Format | Manifest | Components |
|---|---|---|
| Agent Plugins | `plugin.json` at the plugin root | skills, MCP only |
| Cursor plugin | `.cursor-plugin/plugin.json` | skills, MCP, rules, agents, commands, hooks, variables |

Both load. Precedence between a root `plugin.json` and `.cursor-plugin/plugin.json` in the same folder is NOT documented [U]. Docs say: "Include either a root `plugin.json` ... or `.cursor-plugin/plugin.json`".

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `name` | yes | string | lowercase kebab-case; alphanumerics, hyphens, periods; must start and end alphanumeric (e.g. `prompts.chat`) |
| `description` | no | string | |
| `version` | no | string | semver |
| `author` | no | object | `name` (required inside), `email` (optional). `url` is not listed [U] |
| `homepage`, `repository` | no | string | URLs |
| `license` | no | string | |
| `keywords` | no | array | |
| `logo` | no | string | "Relative path to a logo file in the repo (e.g., `assets/logo.svg`), or an absolute URL." Examples never use a `./` prefix. Relative paths resolve to raw.githubusercontent.com URLs (repo + commit SHA + plugin path). Checklist: "All paths in manifest are relative and valid (no `..`, no absolute paths)". |
| `rules`, `agents`, `skills`, `commands` | no | string or array | path(s) to files or directories |
| `hooks` | no | string or object | path to hooks config, or inline |
| `mcpServers` | no | string, object or array | path, inline config, or array of either; "Overrides default `mcp.json` discovery" |
| `variables` | no | object | JSON Schema (top level `{type:object, properties}`) naming user-set values, substituted into `${VAR}` placeholders |

`displayName` is NOT a documented field (not in the field tables or examples) [U whether unknown keys are ignored or rejected].

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/<name>/SKILL.md` | `skills` | replaces |
| Rules | `rules/` (`.md`, `.mdc`, `.markdown`) | `rules` | replaces |
| Agents | `agents/` (`.md`, `.mdc`, `.markdown`) | `agents` | replaces |
| Commands | `commands/` (`.md`, `.mdc`, `.markdown`, `.txt`) | `commands` | replaces |
| Hooks | `hooks/hooks.json` | `hooks` | replaces [by the general rule] |
| MCP | `mcp.json` (root) | `mcpServers` | replaces ("Overrides default `mcp.json` discovery") |
| Root skill | `SKILL.md` at root | - | only when no `skills/` dir and no `skills` field |

Docs: "If a manifest field is specified ... it replaces folder discovery for that component. The default folder is not also scanned."

## Other files
- MCP file name is `mcp.json` (no dot) at the plugin root, for both formats. `.mcp.json` is NOT a default; it works only if named in `mcpServers`.
- Variables expanded in MCP `command`, `args`, `env` values and `cwd`: `${CURSOR_PLUGIN_ROOT}` and `${CLAUDE_PLUGIN_ROOT}`. The standard's `${PLUGIN_ROOT}` / `${PLUGIN_DATA}` are NOT expanded.
- Hooks file: `hooks/hooks.json`, shape `{"hooks": {"<camelCaseEvent>": [{"command": "...", "matcher": "..."}]}}` (events such as `sessionStart`, `afterFileEdit`, `beforeShellExecution`). The `version: 1` key from Cursor's own hooks docs is not shown here [U].
- Marketplace (multi-plugin repos only): `.cursor-plugin/marketplace.json`, required `name`, `owner{name}`, `plugins[]` (each `name` + `source` path inside the repo); 10 MB max. A one-plugin repo needs none.
- Local install: `~/.cursor/plugins/local/<plugin>/` containing either manifest format; restart or "Developer: Reload Window". Symlinks load only if the target is inside that folder. A local plugin is loaded alongside an installed plugin of the same name.
- Submit for review at cursor.com/marketplace/publish.

## Rules and limits
- Name: see `name` row. Skill, agent and command `name` frontmatter: lowercase kebab-case.
- Required frontmatter: skills `name` + `description`; agents `name` + `description`; commands optional `name`, `description`; rules `description`, `alwaysApply`, `globs`.
- All manifest paths relative, no `..`, no absolute paths.
- Logo: no size or format limits stated; examples use SVG; PNG not forbidden [U].

## Open questions
- Is `./assets/icon.png` accepted for `logo`? Docs only show `assets/...` without `./` [U].
- Does an unknown `displayName` key break validation? [U]
- Precedence when both root `plugin.json` and `.cursor-plugin/plugin.json` exist [U].
- Does `hooks` path replace `hooks/hooks.json` default? Implied by the general replace rule, not stated per field.
- `author.url` accepted? [U]
