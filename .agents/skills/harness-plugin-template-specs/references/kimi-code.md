# Kimi Code CLI

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01):
- https://www.kimi.com/code/docs/en/kimi-code-cli/customization/plugins - official plugin page: manifest, install, marketplace, commands, agents, MCP, hooks (primary source for everything below unless tagged).
- https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html - skills page (read; SKILL.md format is the Agent Skills one, see agent-skills.md; no manifest or path facts beyond the plugin page).
- https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents.html - agent file format (read; says nothing about plugin paths).
- https://www.kimi.com/code/docs/en/kimi-code-cli/customization/mcp.html and .../hooks.html - schemas reused by plugin `mcpServers` and `hooks` (read; nothing extra on plugin paths or manifest keys).
- Tag SP = seen only in obra/superpowers' `.kimi-plugin/plugin.json` (v7.0.2), not in the official page.
- Tag S4 = https://github.com/vercel-labs/skills/blob/main/docs/agents.md (Kimi Code CLI listed under `.agents/skills/`).

## Manifest

A plugin is a directory or zip with a manifest at either of:

1. `<plugin_root>/kimi.plugin.json`
2. `<plugin_root>/.kimi-plugin/plugin.json`

If both exist, `kimi.plugin.json` takes precedence.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `name` | yes | string | the plugin id; must match `[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*(@[A-Za-z0-9_-]+)?` |
| `version`, `description`, `keywords`, `author`, `homepage`, `license` | no | display metadata | types not stated; superpowers (SP) uses semver string, string, string[], `{name,email}`, URL, SPDX |
| `interface` | no | object | shown in `/plugins`: `displayName`, `shortDescription`, `longDescription`, `developerName`, `websiteURL`; plus display-only `mcpOverrides` (by MCP server name: `displayName`, `description`, `iconUrl`), `skillOverrides` (by skill dir name: `displayName`, `description`), `defaultLocale`, `locales` (`./` dir of `<locale>.json`). No length limits are documented |
| `interface.capabilities` | no | - | **not in the official field list**; SP uses `["Interactive","Read","Write"]`. What Kimi does with an unknown `interface` key is not documented (checked 2026-12-01: the page names only `tools`, `apps`, `inject`, `configFile` as ignored with a diagnostic) [U] |
| `skills` | no | `./` path or list of `./` paths inside the plugin root | if omitted, only a root `SKILL.md` is a skill root (a `skills/` folder is NOT auto-discovered) |
| `agents` | no | `./` path(s) to agent files/dirs inside the plugin root | if omitted, `agents/` is auto-discovered |
| `commands` | no | `./` path or list; directory (every `.md` under it, recursive) or a single `.md` file | commands are namespaced `<plugin>:<command>`; non-`.md` or missing path = diagnostic, ignored |
| `sessionStart.skill` | no | string | plugin skill (its frontmatter `name`, no `<plugin-id>:` prefix) loaded into the main agent at session start/resume |
| `skillInstructions` | no | string | extra instructions appended whenever a skill of this plugin is loaded (official, not only SP) |
| `systemPrompt` | no | string | inline instructions added to the system prompt while enabled; max 32 KB |
| `systemPromptPath` | no | `./` path to a UTF-8 file | appended after `systemPrompt`; max 32 KB; read at install/reload; all plugins together max 64 KB |
| `mcpServers` | no | object keyed by server name | reuses Kimi's MCP schema; stdio `{command,args,cwd?}` or HTTP `{url}`; `command` may be on `PATH` or `./`-relative; `cwd` must start with `./` and stay inside the plugin root or the server is ignored; enabled by default |
| `hooks` | no | array of `{event, matcher, command, timeout}` | same fields as `[[hooks]]` in `config.toml`; run with cwd = plugin root; env `KIMI_CODE_HOME`, `KIMI_PLUGIN_ROOT` |
| `tools`, `apps`, `inject`, `configFile` | - | - | unsupported runtime fields: diagnostics only, ignored |

## Component paths

| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | none (only root `SKILL.md` when `skills` omitted) | `skills` | n/a: set `"skills": "./skills/"` explicitly |
| Agents | `agents/` | `agents` | page says "if omitted, `agents/` is auto-discovered"; add vs replace when set is not stated; re-checked 2026-12-01, the page only says "declare one or more `./` directories (or simply place an `agents/` directory)" [U] |
| Commands | none | `commands` | n/a |
| MCP servers | none | `mcpServers` (inline only; no separate file documented) | n/a |
| Hooks | none | `hooks` (inline only) | n/a |

Plugin skills are listed/invoked as `<plugin-id>:<skill-name>` (e.g. `/skill:my-plugin:using-my-plugin`); a bare name never resolves. Plugin agents rank below user, project and `--agent-file` agents on name collision.

## Other files

- Install: `/plugins install <path-or-url>` (local dir, zip URL, or GitHub URL). GitHub forms: `https://github.com/<owner>/<repo>` (latest release, else default branch), `.../tree/<ref>`, `.../releases/tag/<tag>`, `.../commit/<sha>`. A one-plugin repo needs no marketplace file.
- After install/enable/disable/remove: `/reload` or `/new`. Local installs are copied to `$KIMI_CODE_HOME/plugins/managed/<id>/`. Plugins are per-user, not per-project.
- Custom marketplace JSON (`/plugins marketplace <path-or-url>` or env `KIMI_CODE_PLUGIN_MARKETPLACE_URL`): `{"version":"2","plugins":[{"id","displayName","source"}]}`; each entry needs `id` and `source` (local path, zip URL, GitHub URL); optional `clients` (`desktop`, `cli`) and `platforms` (`macos`, `windows`, `linux`, `cloud`). No fixed file name or location is mandated.
- Plain (non-plugin) skills: `.agents/skills/` project, `~/.agents/skills/` global (S4).
- Command file: Markdown with optional frontmatter `name`, `description`; `$ARGUMENTS` placeholder.
- Variables: only `KIMI_CODE_HOME` and `KIMI_PLUGIN_ROOT` in hook processes; `${plugin_sections}` / `${base_prompt}` in custom SYSTEM.md templates (not manifest variables).

## Rules and limits

- `name` regex above (dots and one optional `@suffix` allowed).
- All paths must be `./`-relative and stay inside the plugin root after symlink resolution; broken manifests or unsafe paths show as diagnostics in `/plugins info <id>` and do not affect other sessions.
- `systemPrompt` and `systemPromptPath` each 32 KB; 64 KB total across enabled plugins.
- No icon field, no `displayName` or `shortDescription` length limit documented (confirmed 2026-12-01: the only documented limits are the 32 KB and 64 KB prompt ones).

## Open questions

- `interface.capabilities`: whether an unknown key under `interface` (or at the top level) is ignored silently, warned about or an error. Not documented on the plugin, skills, agents, MCP or hooks pages (read 2026-12-01) [U].
- `author` object shape: not in the official page [U].
- Whether a set `agents` path adds to or replaces `agents/` [U].
- Skills, agents, MCP and hooks sub-pages were read 2026-12-01: they add no path, manifest or limit facts beyond the plugin page.
