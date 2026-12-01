# Muse Code (Meta)

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01). "Muse" is Meta's Muse Code CLI (`muse`); the plugin surface is a Developer Preview and may change. Docs were checked against Muse Code 1.3.0.
- https://meta-models.github.io/muse-code-sdk/next/guides/plugins/ - plugins guide (overview, storage, not-yet-supported list).
- https://meta-models.github.io/muse-code-sdk/next/guides/plugins/reference/manifest/ - every field of `.muse-plugin/plugin.json`, ids, paths, limits, manifest selection.
- https://meta-models.github.io/muse-code-sdk/next/guides/plugins/concepts/marketplaces-and-updates/ - catalog lookup and native `marketplace.json`.
- https://meta-models.github.io/muse-code-sdk/next/guides/plugins/concepts/compatibility/ - how Agent Plugins, Claude and Codex packages are imported.
- https://meta-models.github.io/muse-code-sdk/next/guides/plugins/reference/cli/ - `muse plugins` commands and marketplace source forms.
- https://dev.meta.ai/docs/muse-code/extending - skills locations (standalone).
- Tag SP = obra/superpowers v7.0.2 `.muse-plugin/plugin.json` (matches the official shape).

## Manifest

Native manifest: `.muse-plugin/plugin.json` at the plugin root; UTF-8 JSON, at most 256 KiB. Muse picks one manifest per package and never falls back if the chosen one is invalid:

1. root `plugin.json` whose `$schema` is exactly `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json` (Agent Plugins 1.0.0, authoritative when present)
2. `.muse-plugin/plugin.json`, then `.claude-plugin/plugin.json`, then `.codex-plugin/plugin.json` (first wins, `multiple-manifests` warning).

A root `plugin.json` with another `$schema` is ignored (`ignored-root-manifest`); one with another URI under `https://agent-plugins.org/schemas/` rejects the whole package (`unsupported-agent-schema`). When the Agent Plugins root manifest wins, a nested `.muse-plugin/` is an inactive overlay: its `name` must equal the root `name`, every other key is reported `agent-overlay-inactive`, nothing in it runs. From an Agent Plugins package Muse imports only `skills/<dir>/SKILL.md` (id = `<dir>`); root `mcp.json` stays inactive, hooks and commands are not imported.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `schemaVersion` | yes | integer | exactly `1` |
| `name` | yes | string | plugin id, `^[a-z0-9][a-z0-9._-]{0,79}$`; not a reserved id (`loop`, `muse-core`, built-in plugin ids) |
| `displayName` | no | string | also read from `interface.displayName`; no length limit documented |
| `version` | yes | string | any non-blank string, not parsed as semver |
| `description` | yes | string | non-empty |
| `compat.manifestDir` | yes | string | must equal the directory holding the manifest: `.muse-plugin` |
| `compat.source` | no | string | informational; write `native`; not checked |
| `capabilities` | yes | object | present even when empty; keys are families, each an array |
| `capabilities.skills[]` | no | `{id, path, enabledDefault?}` | `id` per the id grammar; `path` to a `SKILL.md` file (`/`-relative, no leading `./` needed); other keys ignored |
| `capabilities.commands[]` | no | `{id, path, enabledDefault?}` | `path` to a Markdown template; id must differ from every skill id |
| `capabilities.hooks[]` | no | `{id, event, command, ...}` | exactly eight fields, any other key (even `matcher`) is an error; needs `muse plugins approve` |
| `capabilities.mcpServers[]` | no | `{id, transport?, command? or url}` | needs approval; no `env`, `headers` or credentials |
| `capabilities.reminders[]` | no | `{id, path, decision, ...}` | needs approval; advanced |
| `when` | no | `{"env": {"VAR": "value"}}` | plugin loads only when every variable matches |
| `meta` | no | object | reserved, accepted and ignored |

SP's `compat.source` `"native"`, `manifestDir` and skill `{id, path}` entries match this. Unknown top-level keys and unknown keys under `capabilities` are warnings (`unsupported-field`) and ignored. The keys `tools`, `agents`, `outputStyles`, `settings`, `apps`, `developerPrompts` are `unsupported-capability`: an error at the top level, a warning under `capabilities` when another supported capability exists.

## Component paths

| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | none: each skill is listed in the manifest (native form) | `capabilities.skills[].path` | n/a; nothing is auto-discovered in a native plugin |
| Commands | none | `capabilities.commands[].path` | n/a |
| Hooks | none (any script path) | `capabilities.hooks[].command` (argv array; path-like elements follow the path rules) | n/a |
| MCP servers | none | `capabilities.mcpServers[]` | n/a |
| Standalone skills (not plugin) | `.agents/skills/<id>/SKILL.md` project, `~/.agents/skills` and `$XDG_CONFIG_HOME/muse/skills` user; also scans `.claude/skills` and `.codex/skills` | - | - |

Path rules: relative to the plugin root with `/`; no absolute path, no `..`, must stay inside the root including through symlinks (`unsafe-path`); must be an existing regular file (`missing-capability-path`). Install refuses a package containing any symlink.

## Other files

- Marketplace: catalog looked up in a directory or checkout in this order, first found wins: `marketplace.json` (native), `.agents/plugins/marketplace.json` (Codex), `.claude-plugin/marketplace.json` (Claude). **`.muse-plugin/marketplace.json` is not a looked-up location** (SP ships one; Muse does not read it). Codex and Claude catalogs are translated; entries pointing at other repos are materialised only when the marketplace was added from git.
- Native `marketplace.json`: `{"schemaVersion":1,"source":"local","plugins":[{"name","version","install":{"transport":"local-path","source":"<dir relative to catalog>"},"integrity":{"digest":"sha256:<64 hex>"},"availability":{"status":"available"|"deprecated"|"blocked"}}]}`; `name` must equal the package manifest `name`.
- Install: `muse plugins marketplace add <name> <source>` where source is a `marketplace.json`, a directory, a git URL (optional `#ref`) or `owner/repo` shorthand; then `muse plugins install <plugin>@<name>`. `muse plugins install <path>` installs a local directory (`--scope user|project`). There is no direct `install owner/repo` form and no public catalog yet. `muse plugins validate <path>` checks a plugin offline.
- Variables: plugin processes get `MUSE_PLUGIN_ROOT` and `MUSE_PLUGIN_DATA_DIR`.
- Store: `~/.local/share/muse/plugins/` (`$XDG_DATA_HOME`), settings in `~/.config/muse/settings.json`.

## Rules and limits

- Ids (plugin and capability): `^[a-z0-9][a-z0-9._-]{0,79}$`; skills, commands and reminders share one `/<plugin-id>:<id>` namespace.
- Manifest 256 KiB; package at most 4,096 entries and 16 directory levels; no symlinks; `SKILL.md` at most 256 KiB; 8,192 capability declarations.
- Agent Plugins root `name`: 1-64 of `a-z0-9.-`, start and end alphanumeric, no `--` or `..`.
- Icon: no icon field exists in the native manifest (an `icon` key would be an unknown-key warning).

## Open questions

- None on the manifest. Not verified: a snippet from the Meta Wearables docs (https://wearables.developer.meta.com/docs/develop/dat/ai-assisted/) mentions `export MUSE_EXPERIMENTAL_PLUGINS=1` before `muse plugins marketplace add`; the plugin docs read do not mention it, so whether plugins are gated behind it in some builds is unknown [U].
