# VS Code agent plugins (experimental)

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01; fetched via a scraping proxy because direct fetch was blocked):
- https://code.visualstudio.com/docs/agents/reference/agent-plugin-reference - manifests, layouts, hooks, MCP, formats
- https://code.visualstudio.com/docs/agent-customization/agent-plugins - end-user page (install, update, settings); read 2026-12-01, adds no layout rules beyond the reference page

## Manifest
VS Code auto-detects the format from the root manifest and format-specific paths:

| Format | Manifest |
|---|---|
| Agent Plugins 1.0 | root `plugin.json` with `$schema` = `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json` |
| Copilot (default when no marker found) | `plugin.json` |
| Claude | `.claude-plugin/plugin.json` |
| Legacy OpenPlugin | `.plugin/plugin.json` |

A root `plugin.json` declaring the canonical Agent Plugins `$schema` uses Agent Plugins semantics; without it the Copilot format is the default. Both docs pages (re-read 2026-12-01) say VS Code "auto-detects the plugin format by checking the root manifest and format-specific manifest paths", that a root `plugin.json` declaring the canonical Agent Plugins `$schema` "uses Agent Plugins semantics", and that Copilot is only the default "when no other format marker is found". So the `$schema` marker should win over `.claude-plugin/plugin.json`, but no sentence says so for the both-present case [U] (Copilot CLI states it outright; see copilot-cli.md). The tables name only the 1.0.0 `$schema`; 1.1.0 is not documented for VS Code. The end-user page adds: legacy Copilot names allow lowercase letters, digits, hyphens (no periods); Agent Plugins 1.0 names also allow periods; skill `name` must be plain kebab-case or the skill is silently skipped.

Agent Plugins fields: same as the standard (`$schema`, `name` required; `version`, `description`, `author`, `homepage`, `repository`, `license`, `keywords`, `extensions` optional). Skills and MCP are not listed in the manifest; agents, hooks, commands and MCP definitions are not top-level manifest fields.

## Component paths
Agent Plugins format:
| Component | Path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/` | none | n/a |
| MCP | `mcp.json` (portable format) | none | n/a |
| Custom agents | `com.github.copilot/agents/*.agent.md` | none | n/a |
| Slash commands | `com.github.copilot/commands/` | none | n/a |
| Rules | `com.github.copilot/rules/` | none | n/a |
| Hooks | `com.github.copilot/hooks/hooks.json` | none | n/a |
| Automation templates | `automations/*.automation.md` at plugin root | `extensions["com.github.copilot"].automations.paths` (paths relative to `com.github.copilot/`) | paths ADD to default; `exclusive: true` replaces |

Claude format: MCP `.mcp.json`, hooks `hooks/hooks.json`. Copilot format: hooks `hooks.json` at plugin root.

## Other files
- Hook command root token: Agent Plugins `${PLUGIN_ROOT}`; Copilot `${PLUGIN_ROOT}`; Claude `${CLAUDE_PLUGIN_ROOT}`; legacy OpenPlugin `${PLUGIN_ROOT}`. `${PLUGIN_DATA}` is writable persistent state (Agent Plugins). VS Code preserves these placeholders for the plugin runtime to expand.
- Hook file shape example (Copilot schema): `{"version":1,"hooks":{"preToolUse":[{"type":"command","command":"...","timeoutSec":10}]}}`.
- Claude-format MCP (`.mcp.json`) expands `${CLAUDE_PLUGIN_ROOT}` in command, args, cwd, env, envFile, url, headers.
- Marketplaces: setting `chat.plugins.marketplaces` (experimental): `owner/repo[#ref|sha]`, https `.git` URL, SCP-style git remote, or `file:///` path. Marketplace schema = Claude marketplace docs. A marketplace plugin may use npm/PyPI sources.
- Local dev copy: setting `chat.pluginLocations` `{ "/path": true }`.
- Project settings: `.claude/settings.json` or `.github/copilot/settings.json` with `extraKnownMarketplaces` and `enabledPlugins` (`plugin@marketplace`).
- Note on the page: the Local harness is deprecated (removal February 2027) in favour of the Copilot harness.

## Rules and limits
- Name and field limits: those of the Agent Plugins standard; no VS Code-specific limits stated.
- Plugin hooks run in addition to workspace/user hooks.

## Open questions
- No icon/logo requirement on either VS Code page (re-read 2026-12-01) [U].
- Rules component format is not described on either page beyond `com.github.copilot/rules/` [U].
- Detection precedence when several manifests exist is only implied (see Manifest) [U].
