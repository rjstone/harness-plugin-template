# Devin

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01; fetched via a scraping proxy because direct fetch was blocked):
- https://docs.devin.ai/cli/extensibility/plugins/overview - Devin CLI plugins (manifest, compatible formats, MCP, dependencies, install).
- https://docs.devin.ai/cli/extensibility/hooks/overview - hooks JSON format and where hooks live.

## Manifest
Devin's own: `.devin-plugin/plugin.json`. Documented precedence: `.devin-plugin/plugin.json` > `.claude-plugin/plugin.json` > root `plugin.json` (Agent Plugins 1.0.0). A repo with none of them but `skills/<name>/SKILL.md` installs as a skills-only plugin named after the repo (skills.sh layout).

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `name` | yes | string | lowercase alphanumerics with single `-` or `.` separators; unique among installed plugins; it is the `/<name>:<skill>` namespace |
| `version`, `description`, `homepage`, `repository`, `license` | no | string | descriptive |
| `author` | no | `{name, email}` | |
| `keywords` | no | string[] | |
| `logo` | no | string | URL or path relative to the plugin directory (e.g. `assets/logo.png`) |
| `platforms` | no | string[] | `cloud`, `local`, `security`; default everywhere |
| `skills` | no | string or string[] | plugin-root-relative; replaces default `skills/`; `[]` disables; no absolute, `~`, `..` |
| `mcpServers` | no | path, path[], `{paths, exclusive}` or inline map | see below |
| `requiredPlugins`, `optionalPlugins`, `forbiddenPlugins` | no | source list | dependency/governance lists |

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/<name>/SKILL.md` | `skills` | replaces |
| Rules (always-on) | `AGENTS.md` at plugin root | none | always loaded |
| Rules (triggered) | `rules/*.md` (Windsurf-style `trigger` frontmatter) | none | loaded independently of `skills` |
| Subagents | `agents/<name>.md` or `agents/<name>/AGENT.md`; named `<plugin>:<name>`; local agents only (CLI, Desktop) | none | n/a |
| Hooks | `hooks.json` at plugin root (not `hooks/hooks.json`) | none | n/a; links to Devin's lifecycle-hooks format (below); wrapper key not stated [U] |
| MCP | `.mcp.json` at root; `mcp.json` too for Agent Plugins root-manifest plugins | `mcpServers` | inline non-empty map or `exclusive: true` suppresses root files; path list adds; first source wins on name collision |
| Commands | not documented | | |

## Other files
- Root `plugin.json` (Agent Plugins) plugins: root `mcp.json` is read after `.mcp.json` (`.mcp.json` wins on collision). MCP entries may use `type` (`stdio`, `streamable-http`, `sse`) instead of `transport`. `${PLUGIN_ROOT}` and `${CLAUDE_PLUGIN_ROOT}` expand to the plugin root; `${PLUGIN_DATA}` (args, env, cwd) only for root-`plugin.json` plugins. `./`-prefixed `command` resolves against the plugin root. Legacy Devin/Claude layouts never read `mcp.json` unless declared in the manifest. `${NAME}` placeholders for credentials; client secrets in MCP config are rejected.
- Claude layout via `.claude-plugin/plugin.json`: root `.mcp.json` and manifest `mcpServers` honored.
- Hooks are best effort, fail open; cloud sessions run command hooks only.
- Hooks format (hooks overview page): Claude-style, Devin's own JSON: event names `PreToolUse`, `PostToolUse`, `PermissionRequest`, `UserPromptSubmit`, `Stop`, `PostCompaction`, `SessionStart`, `SessionEnd`; each event holds `[{"matcher": "<regex>", "hooks": [{"type": "command"|"prompt", "command": ...}]}]`. In `.devin/hooks.v1.json` the object is the entire file (no wrapper); elsewhere it sits under a `"hooks"` key (`.devin/config.json`, `.claude/settings.json`). The page describes plugin `hooks.json` only as "lifecycle hooks", so the plugin file is presumably the bare form (as `hooks.v1.json`) [U]. It is not Agent Plugins 1.1's schema as far as any page shows.
- Install: `devin plugins install owner/repo`, `owner/repo#subpath`, git URL, or `--local ./dir`. Repo-level config `.devin/config.json`.

## Rules and limits
- Name rule above. Only `name` required.
- Paths must stay inside the plugin (no absolute, `~`, `..`).
- Root `AGENTS.md` is injected into every session of anyone who installs the plugin.
- One repo (or one `git-subdir`) is one plugin.

## Open questions
- Whether a plugin's root `hooks.json` is the bare object (like `.devin/hooks.v1.json`) or wrapped in `"hooks"`: the plugins page only links to the lifecycle-hooks format [U].
- Whether Devin reads `commands/` [U]; no mention.
- Whether root-`plugin.json` plugins are validated against the Agent Plugins schema beyond a warning on unknown `$schema` version.
