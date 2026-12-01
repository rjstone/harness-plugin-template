# Google Antigravity

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01; fetched through a scraping proxy because the session could not resolve antigravity.google directly):
- https://antigravity.google/docs/plugins - what a plugin bundles, install paths, CLI install commands
- https://antigravity.google/docs/build-plugins - directory structure, manifest fields, component formats, validation, warnings in multi-tool repos
- https://antigravity.google/docs/mcp - `mcp_config.json` structure
- https://antigravity.google/docs/subagents - subagent frontmatter (`model` tiers)
- https://antigravity.google/schemas/v1/plugin.json - hosted JSON schema (fetched)

## Manifest
- Locations: `<plugin-root>/plugin.json` or `<plugin-root>/.antigravity-plugin/plugin.json`.
- Precedence: `.antigravity-plugin/plugin.json` wins over a root `plugin.json` (the root one is "shadowed"; `agy plugin validate` warns about it, which the docs call safe in multi-tool repos). The marketplace bundler promotes the dot-folder file to the root `plugin.json`.
- Component dirs and `mcp_config.json`, `hooks.json` stay at `<plugin-root>` even when the manifest is in `.antigravity-plugin/`.
- Optional `README.md` at `<plugin-root>/README.md` or `.antigravity-plugin/README.md` is shown in the marketplace detail view.
- Keys are case-sensitive. Unknown keys are ignored (`agy plugin validate` reports them); a known key with the wrong type stops the plugin loading. The schema has `additionalProperties: false`.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `$schema` | no | string | `https://antigravity.google/schemas/v1/plugin.json` |
| `name` | yes (schema; CLI install; marketplace) | string | Docs page: lowercase kebab-case `^[a-z0-9]+(-[a-z0-9]+)*$`, warning (not error) otherwise. Hosted schema is looser: `^[a-zA-Z0-9_-]+$`. Defaults to the folder name for a local folder with no name. Namespaces MCP servers as `<name>_<server>`. |
| `displayName` | marketplace | string | Alias `display_name` (displayName wins). Omit "Plugin"/"MCP" suffixes; do not start with "Antigravity", "Gemini", "Claude", "Cursor". |
| `description` | marketplace | string | 1-2 sentences, 120-160 chars recommended. No hard limit stated. |
| `version` | marketplace | string | Any string accepted; semver recommended. Missing version is a warning. |
| `logo` | marketplace | string | See "Rules and limits". |
| `suggestedPrompts` | recommended (marketplace checklist lists it) | string[] | Max 3 items, each non-empty. Alias `suggested_prompts`. |
| `skills` | no | string or string[] | Extra skill folders relative to plugin root; adds to `skills/`. |
| `disabled` | no | boolean | Starts disabled; user choice wins. |
| `author` | marketplace | string or `{name, email, url}` | Docs: `url` must be `https://`. |
| `homepage` | recommended | string | https URL. |
| `repository` | no | string | https URL. |
| `license` | recommended | string | SPDX id. |
| `keywords` | recommended | string[] | Lowercase. |
| `extensions` | no | object of objects | Client-specific settings keyed by namespace. |
| `source`, `sourcePath`, `source_path` | no | string | Deprecated, set by imports; do not set. |

Marketplace submission needs: `name`, `displayName`, `description`, `version`, `logo`, `suggestedPrompts`, `author`, plus `README.md` and the bundled logo.

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/<name>/SKILL.md` (frontmatter `name` must equal folder; `description` 1-1024) | `skills` | adds |
| MCP servers | `mcp_config.json` (root of plugin) | none | n/a |
| Agents / subagents | `agents/<name>.md` or `agents/<name>/agent.md` | none | n/a |
| Rules | `rules/AGENTS.md` (or `rules/GEMINI.md`) always-on; `rules/<name>.md` with `trigger` frontmatter | none | n/a |
| Hooks | `hooks.json` (plugin root) | none | n/a |
| Assets | `assets/` (example `assets/logo.svg`) | `logo` | n/a |
| Scripts | `scripts/` (keeps 0755 in marketplace bundles) | none | n/a |

Agent frontmatter: `name`, `description` required; optional `mainAgent`, `subagent`, `model` (`inherit`, `flash_lite`, `flash`, `pro`; the subagents page lists only `inherit`, `flash`, `pro`), `tools`, `commandExecutionPolicy` (`off`, `auto`, `eager`, `sandbox`), `skills`, `inheritMcp`, `inheritCustomizations`. Rule frontmatter: `trigger` = `always_on` | `model_decision` (needs `description`) | `glob` (needs `globs` as a comma-separated string, not a YAML array) | `manual`.

## Other files
- MCP file: `<plugin-root>/mcp_config.json`, root object `{"mcpServers": {...}}`. Each server has exactly one transport: `command` (+ `args`, `env`, `cwd`) for stdio, or `serverUrl` for remote Streamable HTTP (`url` is accepted as an alias). Other props: `headers`, `oauth`, `authProviderType`, `variables` (inside the server entry, not at root), `disabled`, `enabledTools`, `disabledTools`, `tools`, `timeoutSeconds`. No `type` field is documented. Global file `~/.gemini/config/mcp_config.json`; workspace `.agents/mcp_config.json`.
- Hooks file: `<plugin-root>/hooks.json`, Antigravity's own schema: top-level keys are named hook groups containing event arrays (`PreToolUse`, `PostToolUse` take `{matcher, hooks:[...]}`; `SessionStart`, `PreInvocation`, `PostInvocation`, `Stop` take a flat handler array); optional `"enabled": true` per group. Use relative script paths (`./scripts/...`), not `${PLUGIN_ROOT}`. `hooks/hooks.json` is not loaded (warning).
- Variables (MCP only): `${PLUGIN_ROOT}` (read-only install dir `~/.gemini/config/plugins/<name>`), `${PLUGIN_DATA}` (writable); expanded in `args`, `cwd`, `env` values; both are also exported as env vars, so do not repeat them in `env`. `${VAR}` from `variables` expands in `command`, `args`, `env`, `url`, `headers`, `oauth`.
- Files that make `agy plugin validate` warn (harmless in multi-tool repos): `.mcp.json`, `mcp.json`, repo-root `AGENTS.md` (not loaded; only `rules/AGENTS.md` is), a shadowed root `plugin.json`, root `GEMINI.md`, `hooks/hooks.json`, `commands/`.
- Install: `agy plugin install https://github.com/<owner>/<repo>`, or a local dir; `agy plugin validate [--strict|--json] <dir>`; manual placement in `<workspace>/.agents/plugins/` or `~/.gemini/config/plugins/`. Marketplaces: `antigravity-plugins-official`, `antigravity-plugins-partners` (no custom marketplace file is documented).
- `agy plugin import gemini|claude` migrates existing Gemini extensions or Claude plugins.

## Rules and limits
- Name: see table; kebab-case to be marketplace-safe; MCP tool names become `<plugin>_<server>`.
- `logo`: relative path to a bundled file (`.png`, `.svg`, `.jpg`, `.jpeg`, `.webp`) with no scheme and no leading `/`; or an https URL on google.com, gstatic.com, googleusercontent.com. Anything else is ignored. Docs: 1:1 square, >= 128x128 px, about 10% transparent padding, legible on light and dark. A missing logo is a Note (generic icon).
- Skill names: lowercase kebab, 1-64 chars, equal to folder; description 1-1024.
- Invalid loads: wrong-typed known manifest key stops the plugin.
- Agents: only `name` and `description` are required; `model` takes only Antigravity tiers (`inherit`, `flash_lite`, `flash`, `pro`), never Claude names such as `sonnet`. Omit `model` to get `inherit`.

## Open questions
- Docs page and hosted schema disagree on the `name` pattern (kebab-case vs letters/digits/`_`/`-`).
- What an agent `model:` value outside `inherit`/`flash_lite`/`flash`/`pro` (for example `sonnet`) does is not documented: no error or fallback is stated [U]. Checked build-plugins and subagents pages; the subagents page omits `flash_lite`.
- `url` vs `serverUrl` for remote MCP: both documented; no `type` key shown. Behaviour of an unknown `type` key is not documented [U] (mcp page checked).
- Exact `hooks.json` compatibility with the Agent Plugins 1.1 draft root `hooks.json` is not documented [U] (hooks page not fetched).
