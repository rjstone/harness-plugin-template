# Qwen Code

Full docs (checked 2026-12-01; fetched through a scraping proxy because the session could not resolve qwenlm.github.io directly):
- https://qwenlm.github.io/qwen-code-docs/en/users/extension/introduction/ - install sources, `qwen-extension.json`, component dirs, variables, conversions
- https://qwenlm.github.io/qwen-code-docs/en/users/extension/agent-plugins/ - Agent Plugins v1 support matrix
- https://qwenlm.github.io/qwen-code-docs/en/users/extension/extension-releasing/ - git, GitHub release and npm layouts

## Manifest
- Native: `qwen-extension.json` at the extension root; installed to `<home>/.qwen/extensions/<name>/`.
- Agent Plugins v1: a root `plugin.json` is kept as is (nothing is generated or rewritten). Its `$schema` must be the canonical `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`.
- Release archives and npm packages must have "a supported root manifest": `qwen-extension.json` or `plugin.json` (Agent Plugins v1).
- Converted on install (not read natively): `gemini-extension.json` becomes `qwen-extension.json` (TOML commands migrated to Markdown; MCP servers, context files and settings kept); Claude plugins are converted (the docs write "`claude-plugin.json` is converted to `qwen-extension.json`"; agents and skills converted); Qoder plugins (`.qoder-plugin/plugin.json`) converted.
- Precedence when a repo has several of these manifests: not documented [U].

| Field (`qwen-extension.json`) | Req | Type / format | Notes |
|---|---|---|---|
| `name` | yes | string | "lowercase or numbers and use dashes instead of underscores or spaces"; expected to match the extension directory name. Prefixes skills and workflows (`<name>:<skill>`). |
| `version` | yes | string | Git installs treat HEAD as latest regardless of this value. |
| `mcpServers` | no | object | Same as `settings.json`; all options except `trust`; settings.json wins on a name clash. |
| `channels` | no | map `{type: {entry, displayName?}}` | Custom channel adapters (code). |
| `contextFileName` | no | string | If unset but `QWEN.md` exists, that is loaded. |
| `commands` | no | string dir (default `commands`) | `.md` files (TOML deprecated but supported). |
| `skills` | no | string dir (default `skills`) | Discovered automatically. |
| `agents` | no | string dir (default `agents`) | `.yaml` or `.md` files. |
| `workflows` | no | dir or list of dirs and `.js` files (default `workflows`) | Off unless `tools.workflowsEnabled`. |
| `settings` | no | `[{name, description, envVar, sensitive}]` | Prompted on install; passed to MCP servers as env vars. |

The docs do not list `description`, `author`, `displayName` or other metadata fields for `qwen-extension.json` (the skills text mentions a "display name", not defined) [U].

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Commands | `commands/` (`.md`; `commands/gcs/sync.md` is `/gcs:sync`) | `commands` | docs: "directory containing" (single dir); treat as replace [U] |
| Skills | `skills/<name>/SKILL.md` | `skills` | same [U] |
| Subagents | `agents/` (`.yaml`, `.md`) | `agents` | same [U] |
| Workflows | `workflows/*.js` (top level of each dir only) | `workflows` | declared entries are used; for converted Claude plugins declared files are the only ones discovered |
| Context | `QWEN.md` | `contextFileName` | n/a |

## Agent Plugins v1 support (root `plugin.json`)
| Capability | Support |
|---|---|
| `skills/*/SKILL.md` (direct children only) | yes |
| stdio MCP (root `mcp.json`) | yes |
| Streamable HTTP MCP | yes (https only, except loopback http) |
| legacy SSE MCP | no, entry skipped |
| commands, agents, hooks, workflows | no, directories ignored |
| Qwen context, settings, channels, apps | no |
| `extensions.*` namespaces | no, ignored |

`${PLUGIN_ROOT}` and `${PLUGIN_DATA}` are expanded once in MCP `args`, env values and `cwd`; `PLUGIN_DATA` persists across updates. Invalid skills are skipped without disabling siblings. `allowed-tools` is parsed but grants nothing.

## Other files
- Variables in `qwen-extension.json`: `${extensionPath}`, `${workspacePath}`, `${/}` or `${pathSeparator}`.
- MCP entries (native): same properties as Gemini-style `settings.json` MCP entries; the intro page shows only `command` and does not list `httpUrl` [U].
- Hooks: no extension hooks file is documented for native extensions [U]; Agent Plugins hooks are ignored.
- Install: `qwen extensions install <owner/repo | git URL | path | archive | archive URL | npm pkg | marketplace[:plugin]> [--ref] [--scope project]`; `qwen extensions link <path>`; in-CLI `/extensions install`. Marketplace sources (Claude marketplaces) via `qwen extensions sources add <source>`; `<marketplace>:<plugin>` installs one plugin.
- Git installs need no tag; `--ref` selects branch, tag or commit.

## Rules and limits
- Name: lowercase letters, digits, dashes; match directory name.
- Workflow `meta.name`: lowercase letters, digits, hyphens, starts with a letter, at most 41 chars; scripts over 256 KiB skipped; a `description` over 500 chars is shortened.
- Older-Git fallback (Git < 2.37) installs public github.com root repos from a source archive; no submodules or LFS; 100 MiB download cap.
- No icon requirement documented.

## Open questions
- Which manifest wins when a repo has `qwen-extension.json`, `plugin.json`, `gemini-extension.json` and `.claude-plugin/` together [U].
- Whether manifest dir fields (`skills`, `commands`, `agents`) add to or replace the default folder [U].
- Whether a root `plugin.json` plus `.claude-plugin/` plugin installs as Agent Plugins or via Claude conversion [U].
- The doc's "claude-plugin.json" is probably `.claude-plugin/plugin.json`; unverified [U].
