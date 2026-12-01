# Augment Auggie CLI

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01):
- https://docs.augmentcode.com/cli/plugins - plugins, marketplaces, `.augment-plugin`, Claude compatibility, variables. Full page re-read with Crawl4AI; it adds nothing on the open items below. Page is for "Auggie 1.x.x (prerelease)".

## Manifest
- Native: `.augment-plugin/plugin.json` in each plugin; `.augment-plugin/marketplace.json` at a marketplace root.
- Also recognized: `.claude-plugin/` ("backwards compatible"; "Auggie recognizes both `.augment-plugin` and `.claude-plugin` directories"; plugin.json schema compatible). For dual-format plugins the docs advise `.augment-plugin` as primary and say Auggie also checks `.claude-plugin`. Precedence when both exist is not stated [U] (re-checked 2026-12-01).
- Plugins are distributed through marketplaces (Git repositories). The only documented install paths are a marketplace (`auggie plugin marketplace add owner/repo`, then enable in `/plugins`) and `auggie --plugin-dir <marketplace dir>` (one run; the docs example passes a marketplace directory, though the best-practices text also passes a plugin dir `./my-plugin`).

Minimal plugin.json shown in docs:
```json
{"name": "my-plugin", "description": "...", "version": "1.0.0", "author": {"name": "..."}, "keywords": ["..."]}
```
| Field | Req | Type / format | Notes |
|---|---|---|---|
| `name` | yes (shown in every example) | string | Requirement and character rules not stated [U] |
| `description`, `version`, `author` (`{name}`), `keywords` | no | string / string / object / string[] | Only these are shown; "schema compatible with Claude Code" |
| `mcpServers` | no | inline map | Docs: MCP servers may be defined "within `plugin.json`" |

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Commands | `commands/*.md` (frontmatter `description`) | none documented | n/a. Command name is `/<plugin>--<marketplace>:<file>` |
| Subagents | `agents/*.md` (frontmatter `description`, `color`) | none documented | n/a |
| Skills | `skills/<name>/SKILL.md` (+ scripts/) | none documented | n/a |
| Hooks | `hooks/hooks.json` | none documented | n/a |
| MCP servers | `.mcp.json` (plugin root) or inline in plugin.json | `mcpServers` | not stated |
| Icon, rules, assets | none documented | none | n/a |

The docs state "Commands, agents, hooks, MCP servers, and skills use the same directory layout" as Claude Code. Manifest path overrides (`skills`, `commands`, ...) are not documented for Auggie [U].

## Other files
- **MCP file**: `.mcp.json`, top-level `{"mcpServers": {name: {command, args}}}`.
- **Hooks file**: `hooks/hooks.json`, Claude schema with top-level `"hooks"` wrapper (`PostToolUse` ... `matcher`, `hooks: [{type: "command", command}]`).
- **Variables**: `${AUGMENT_PLUGIN_ROOT}`, alias `${AUGGIE_PLUGIN_ROOT}`, alias `${CLAUDE_PLUGIN_ROOT}`. The docs list support only in hook commands (`hooks/hooks.json`). No data-dir variable documented.
- **Marketplace manifest** (`.augment-plugin/marketplace.json`), shape shown:
```json
{"name": "my-marketplace", "description": "...", "version": "1.0.0",
 "plugins": [{"name": "x", "description": "...", "version": "1.0.0", "source": "./plugins/x", "category": "...", "tags": ["..."]}]}
```
Field requirements are not tabulated. Only relative `source` paths into the marketplace repo are shown; `"./"` and object sources are not documented [U]. Settings: `enabledPlugins` map of `"plugin@marketplace": bool`.

## Rules and limits
- No documented name pattern, length limit, icon or logo field.
- Command namespacing includes marketplace name, so the marketplace `name` affects command names.
- Plugins load from a marketplace; no documented "install plugin from bare repo" command.

## Open questions
- Precedence between `.augment-plugin/` and `.claude-plugin/` when both exist [U].
- Whether a one-plugin repo with `source: "./"` (as the template's `.claude-plugin/marketplace.json`) resolves [U].
- Whether `${...}` variables expand in MCP configs, skills or commands [U] (docs list hook commands only).
- Whether a root `plugin.json` or root `AGENTS.md` is read [U].
