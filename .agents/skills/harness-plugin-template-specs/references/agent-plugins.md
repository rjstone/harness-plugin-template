# Agent Plugins open standard (1.0.0, 1.1.0 draft)

Full docs (checked 2026-12-01; fetched via a scraping proxy because direct fetch was blocked):
- https://agent-plugins.org/specification - normative spec 1.0.0 (published)
- https://github.com/agentplugins/agent-plugins-spec - spec repo; `spec/1.0.0.md`, `spec/1.1.0.md` (working draft), `schemas/1.0.0/`, `schemas/1.1.0/`
- https://agent-plugins.org/schemas - JSON schemas (`plugin.schema.json`, `mcp.schema.json`)

## Manifest
- Exactly one portable manifest: `plugin.json` at the plugin root. No other file can replace, supplement or override its core fields (spec 5.1).
- Closed schema: allowed top-level fields are only those below. Unknown top-level fields are reported and ignored; any other schema violation rejects the whole plugin.
- Skills and MCP are never declared in the manifest (fixed locations).

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `$schema` | yes | const string | 1.0.0: `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json` (exact). 1.1.0 draft: `.../1.1.0/plugin.schema.json`. |
| `name` | yes | string | 1-64 chars; `a-z 0-9 - .`; first and last alphanumeric; no `--` or `..`. Schema pattern `^(?!.*(?:--\|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$`. Periods allowed. |
| `version` | no | string | Semver recommended, not enforced. |
| `description` | no | string | No length limit in the standard. |
| `author` | no | object | Only `name`, `email`, `url` (all strings); any other key is invalid. |
| `homepage`, `repository`, `license` | no | string | Type-checked only (no URL/SPDX validation). |
| `keywords` | no | string[] | |
| `extensions` | no | object of objects | Keys are reverse-domain namespaces (`com.openai`); contents are client-defined. Non-object value is reported and ignored. |
| `displayName` | no | string | 1.1.0 draft only. Not allowed in 1.0.0 (closed schema). |

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/<name>/SKILL.md` (immediate children only, no deeper search) | none (fixed) | n/a |
| MCP servers | `mcp.json` at root | none (fixed, no inline) | n/a |
| Client files | top-level dir named for the namespace, e.g. `com.github.copilot/` | none | n/a |
| Hooks (1.1.0 draft) | `hooks.json` at root | none | n/a [draft] |
| Icon (1.1.0 draft) | `assets/icon.png` (lowercase `icon` + one extension; PNG must be supported, SVG/WebP optional) | none | n/a [draft] |

Missing locations are not errors. 1.0.0 defines no agents, commands, rules or hooks; those are client-specific.

## Other files
`mcp.json` (1.0.0): top-level object with exactly `$schema` (const `https://agent-plugins.org/schemas/1.0.0/mcp.schema.json`, must match plugin.json's version) and `mcpServers` (object; empty is valid). Each server needs `type`, closed variants:
```json
{ "$schema": ".../1.0.0/mcp.schema.json",
  "mcpServers": {
    "a": { "type": "stdio", "command": "./bin/x", "args": [], "env": {}, "cwd": "${PLUGIN_ROOT}" },
    "b": { "type": "streamable-http", "url": "https://...", "headers": {} } } }
```
- stdio: `command` required, ONE token (bare name or `./`-relative path); no placeholder expansion in `command`. `args`, `env` values and `cwd` expand `${PLUGIN_ROOT}` / `${PLUGIN_DATA}`. `cwd` must start `./`, `${PLUGIN_ROOT}` or `${PLUGIN_DATA}`. `env` must not contain `PLUGIN_ROOT`/`PLUGIN_DATA` keys.
- Remote: `type` is `streamable-http` or `sse` (sse optional for clients); `url` absolute, https unless loopback; `headers` fixed strings; no expansion; no secrets.
- Invalid mcp.json disables MCP for the plugin only; invalid server entries are skipped individually.
- Variables: `PLUGIN_ROOT` (plugin root) and `PLUGIN_DATA` (persistent writable dir) set in stdio subprocess env; `${...}` expansion only in the fields above (not in `command`, `url`, `headers`, env keys).
- Plugin-relative path fields must start with `./` and stay inside the root (symlinks resolving outside are rejected).
- 1.1.0 draft `hooks.json`: top-level `$schema` and `hooks` [per a summary of the draft; shape not verified in full].

## Rules and limits
- Name rule above is the only hard limit; a name violation rejects the plugin.
- Skills must follow the Agent Skills spec (agentskills.io); a bad skill is skipped, not fatal.
- Icon (draft 1.1.0): no required dimensions in the draft text seen.
- Clients must not fetch the `$schema`; they match it against recognised ids. Unsupported version = plugin rejected.

## Open questions
- 1.1.0 is a working draft; hooks.json field details and icon size guidance not fully read [U].
- `description` has no limit here; limits come from individual clients (Copilot legacy 1024, Codex listing fields).
