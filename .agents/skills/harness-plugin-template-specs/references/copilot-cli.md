# GitHub Copilot CLI

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01; fetched via a scraping proxy because direct fetch was blocked):
- https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference - manifest, file locations, precedence
- https://docs.github.com/en/copilot/reference/plugin-and-marketplace-reference - shared Agent Plugins terms and the `com.github.copilot/` layout; read in full 2026-12-01

## Manifest
Format detection: a root `plugin.json` whose `$schema` is exactly `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json` or `.../1.1.0/plugin.schema.json` is read as Agent Plugins. A manifest without one of those exact values is a legacy (Copilot) manifest. A declared but unsupported Agent Plugins version is rejected (no fallback to legacy); a rejected plugin contributes nothing.

Lookup order:
- Agent Plugins: `plugin.json` at the plugin root. It takes precedence over `.plugin/plugin.json` and `.claude-plugin/plugin.json`.
- Legacy, checked in this order: `.plugin/plugin.json`, `plugin.json`, `.github/plugin/plugin.json`, `.claude-plugin/plugin.json`.

Agent Plugins fields: identical to the standard (see agent-plugins.md): `$schema` + `name` required; `version`, `description`, `author{name,email,url}`, `homepage`, `repository`, `license`, `keywords`, `extensions` optional. Unknown top-level fields are reported and ignored. Component path fields (`agents`, `skills`, `hooks`, `mcpServers`, `lspServers`) are NOT Agent Plugins fields.

Legacy fields: `name` required (kebab-case: letters, numbers, hyphens; max 64); `description` max 1024; `version`, `author` (`name` required), `homepage`, `repository`, `license`, `keywords`, `category`, `tags`; component path fields `agents`, `skills`, `commands`, `hooks`, `extensions`, `mcpServers`, `lspServers`.

## Component paths
Agent Plugins plugin:
| Component | Path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/` (fixed; no root `SKILL.md` fallback) | none | n/a |
| MCP | `mcp.json` (fixed) | none | n/a |
| Custom agents | `com.github.copilot/agents/` (`*.agent.md`) | none | n/a |
| Commands | `com.github.copilot/commands/` | none | n/a |
| Rules | `com.github.copilot/rules/` | none | n/a |
| Hooks | `com.github.copilot/hooks/hooks.json` | none | n/a |
| LSP | `com.github.copilot/lsp.json` | none | n/a |

The `com.github.copilot/` locations apply only to Agent Plugins plugins. Both pages (re-read 2026-12-01) say Agent Plugins 1.0 defines only `skills/` and root `mcp.json` as portable components; agents, hooks, commands, rules and LSP are client-specific and read from `com.github.copilot/`. Neither page says a root Agent Plugins plugin also loads Claude-layout `agents/`, `hooks/hooks.json` or `.mcp.json`; the plugin-and-marketplace page's example tree lists no such folders, and the CLI page says legacy plugins "continue to use their own component locations". Treat root `agents/` and `hooks/` as NOT loaded by Copilot CLI for an Agent Plugins plugin (inference from silence; [T] needs an install test). The plugin-and-marketplace page also says Copilot CLI recognises the 1.1.0 `$schema`.

Legacy plugin: agents `agents/` (default, overridable), skills `skills/` (default, overridable; root `SKILL.md` fallback), hooks `hooks.json` or `hooks/hooks.json`, MCP `.mcp.json`, `.github/mcp.json` or `mcpServers` field, LSP `lsp.json` or `.github/lsp.json`. Manifest path fields (`agents`, `skills`, `commands`, `hooks`, `mcpServers`): when omitted defaults are used; the CLI page (re-read 2026-12-01) states no replace/add semantics [U].

## Other files
- MCP (Agent Plugins): `mcp.json` must carry the same Agent Plugins `$schema` version as plugin.json; accepts `stdio`, `streamable-http`, `sse`. Invalid server entries skipped individually.
- Variables (Agent Plugins stdio MCP): `${PLUGIN_ROOT}`, `${PLUGIN_DATA}` (aliases `${COPILOT_PLUGIN_DATA}`, `${CLAUDE_PLUGIN_DATA}`) expand in `args`, `env` values, `cwd`; env vars `PLUGIN_ROOT`/`PLUGIN_DATA` are set. Remote servers get no expansion. In plugin-shipped agent frontmatter `mcp-servers`, `${PLUGIN_ROOT}` (and `CLAUDE_`/`COPILOT_` aliases) expand.
- Marketplace manifest lookup order: `marketplace.json`, `.plugin/marketplace.json`, `.github/plugin/marketplace.json`, `.claude-plugin/marketplace.json`. A root `marketplace.json` therefore wins over `.claude-plugin/`. Install: `copilot plugin install owner/repo` (direct) or `copilot plugin marketplace add` + install `<plugin>@<marketplace>`.
- Installed to `~/.copilot/installed-plugins/<MARKETPLACE>/<PLUGIN>` or `_direct/<SOURCE-ID>/`.

## Rules and limits
- Agents and skills: first-found wins, project/personal definitions beat plugin ones (name collisions silently ignored). Skills deduplicate by `name` in SKILL.md; agents by file name ID.
- MCP servers: last-loaded wins; a plugin's server overrides a same-named user server.
- Agent Plugins name rule as in the standard.

## Open questions
- Hooks schema for `com.github.copilot/hooks/hooks.json` is in the separate hooks reference (not fetched); VS Code's page shows `{"version":1,"hooks":{"preToolUse":[...]}}` [seen in vscode docs].
- `extensions["com.github.copilot"]` manifest keys are not listed on the CLI page (only "client-specific data keyed by reverse-domain namespace"), nor on plugin-and-marketplace-reference [U]. VS Code documents `extensions["com.github.copilot"].automations` (see vscode.md).
- plugin-and-marketplace-reference is now fetched; it is a shared overview and defers all legacy-format and marketplace-catalog fields to the CLI page, so it adds nothing for the legacy format.
