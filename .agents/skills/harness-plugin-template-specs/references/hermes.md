# Hermes Agent

Full docs (checked 2026-12-01; read via Firecrawl scrape because WebFetch could not reach hermes-agent.nousresearch.com):
- https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins - plugin system, discovery paths, capabilities.
- https://hermes-agent.nousresearch.com/docs/guides/build-a-hermes-plugin - manifest, portable Agent Plugins section.
- https://hermes-agent.nousresearch.com/docs/user-guide/features/plugin-catalog - catalog entries and install.

## Manifest
Two package kinds, both under `~/.hermes/plugins/<plugin-name>/` (flat, or one category level; deeper is ignored):

| Kind | Manifest | Also required |
|---|---|---|
| Native | `plugin.yaml` at the plugin directory root | `__init__.py` with `register(ctx)` (or `desktop/plugin.js`, or a `plugin.json`); validate rejects `plugin.yaml` with none of these |
| Portable (Agent Plugins v1.0.0) | root `plugin.json` | none (no Python import). `skills/*/SKILL.md`, root `mcp.json` |

A `.hermes-plugin/` directory is NOT mentioned anywhere in the pages read [U].

`plugin.yaml` fields (docs show `name`, `version`, `description` in the minimal example; none marked required explicitly):

| Field | Req | Type | Notes |
|---|---|---|---|
| `name` | yes (implied) | string | catalog name may differ from manifest name |
| `version`, `description`, `author` | no | string | |
| `provides_tools`, `provides_hooks` | no | string[] | validate checks declared tools match registered |
| `requires_env` | no | list | strings or `{name, description, url, secret}` |
| `capabilities` | no | string[] | privileged surfaces; consent prompt |
| `kind` | no | string | e.g. `platform`; memory providers auto `exclusive` |
| `manifest_version` (1 or 2), `api_version`, `requires_plugins`, `python_dependencies`, `python_runtime`, `config_schema`, `config_keys`, `license`, `homepage`, `tags`, `provides_locales`, `requires_auth`, `oauth` | no | various | unknown fields are ignored with a warning |

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills (portable) | `skills/<name>/SKILL.md`, namespaced `<plugin-name>:<skill>` | none | n/a |
| MCP (portable) | root `mcp.json`; stdio and streamable-http supported, `sse` skipped | none | n/a |
| Skills (native) | registered in code (`ctx.register_skill`) | n/a | |
| Agents, commands, hooks (file based), rules, icons | not documented for portable packages [U] | | |

## Other files
- Portable: `PLUGIN_ROOT` and `PLUGIN_DATA` variables (Agent Plugins names). `plugin.json` rejects unknown top-level fields (Agent Plugins v1); Hermes-specific settings go under the Hermes vendor namespace in `extensions` (exact key not read) [U]. `plugin.json` has no `requires_hermes`; that lives in the catalog entry.
- Installed disabled; enable with `hermes plugins enable <name>`. Install: `hermes plugins install owner/repo` (or git URL; `--no-enable`). Validate: `hermes plugins validate`, `hermes plugins doctor <path>`.
- Project-local `.hermes/plugins/` is not loaded by the gateway. Entry-point packages: group `hermes_agent.plugins`.
- Skills taps (separate from plugins): `hermes skills tap add <owner/repo>`; tap layout not read [U].
- Catalog entry (PR to hermes-agent `plugin-catalog/<name>.yaml`): `name`, `description`, `repo`, 40-hex `sha`, optional `subdir`, `tier`, `category`, etc.

## Rules and limits
- Portable packages: `plugin.json`, skill frontmatter, fixed component locations, `mcp.json` and symlink containment validated locally; schemas are not fetched.
- Duplicate skill qualified names or MCP server names: second loser skipped with warning.
- Agent Plugins support is "an explicit supported subset, not a claim of full conformance".

## Open questions
- `.hermes-plugin/` folder and `plugin.yaml` there [U]: docs say `plugin.yaml` sits at the plugin directory root.
- Name rule for `plugin.json` `name` [U].
- Vendor `extensions` key for Hermes settings [U].
