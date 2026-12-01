# Hermes Agent

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01; fetched via a scraping proxy because direct fetch was blocked):
- https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins - plugin system, discovery paths, capabilities.
- https://hermes-agent.nousresearch.com/docs/guides/build-a-hermes-plugin - manifest, portable Agent Plugins section.
- https://hermes-agent.nousresearch.com/docs/user-guide/features/plugin-catalog - catalog entries and install.
- https://hermes-agent.nousresearch.com/docs/user-guide/features/skills - skills hub, taps, "Publishing a custom skill tap".

## Manifest
Two package kinds, both under `~/.hermes/plugins/<plugin-name>/` (flat, or one category level; deeper is ignored):

| Kind | Manifest | Also required |
|---|---|---|
| Native | `plugin.yaml` at the plugin directory root | `__init__.py` with `register(ctx)` (or `desktop/plugin.js`, or a `plugin.json`); validate rejects `plugin.yaml` with none of these |
| Portable (Agent Plugins v1.0.0) | root `plugin.json` | none (no Python import). `skills/*/SKILL.md`, root `mcp.json` |

A `.hermes-plugin/` directory is NOT mentioned in the build-a-plugin guide or the skills page (grep, 2026-12-01); the guide says native packages use `~/.hermes/plugins/<plugin-name>/plugin.yaml`, portable ones root `plugin.json` "in the same locations" [U for the rest of the docs].

When a folder has both `plugin.yaml` and root `plugin.json`: no precedence is stated. The guide says portable support "does not replace native `plugin.yaml` plus `register(ctx)` plugins", and `hermes plugins validate` accepts a `plugin.yaml` with a `plugin.json` beside it as "something to load" [U which one loads].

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
- Portable: `PLUGIN_ROOT` and `PLUGIN_DATA` variables (Agent Plugins names). `plugin.json` rejects unknown top-level fields (Agent Plugins v1); Hermes-specific settings go under `extensions["com.nousresearch.hermes"]` (e.g. `servers.<name>.trust`, `config_keys`; other harnesses ignore it; guide, 2026-12-01). `plugin.json` has no `requires_hermes`; that lives in the catalog entry.
- Installed disabled; enable with `hermes plugins enable <name>`. Install: `hermes plugins install owner/repo` (or git URL; `--no-enable`). Validate: `hermes plugins validate`, `hermes plugins doctor <path>`.
- Project-local `.hermes/plugins/` is not loaded by the gateway. Entry-point packages: group `hermes_agent.plugins`.
- Skills taps (separate from plugins): `hermes skills tap add <owner/repo>`. A tap is a GitHub repo with `skills/<skill-name>/SKILL.md` directories (default path `skills/`, other path set in `~/.hermes/skills/.hub/taps.json`; optional root `skills.sh.json` groupings); the directory name is the install slug.
- Catalog entry (PR to hermes-agent `plugin-catalog/<name>.yaml`): `name`, `description`, `repo`, 40-hex `sha`, optional `subdir`, `tier`, `category`, etc.

## Rules and limits
- Portable packages: `plugin.json`, skill frontmatter, fixed component locations, `mcp.json` and symlink containment validated locally; schemas are not fetched.
- Duplicate skill qualified names or MCP server names: second loser skipped with warning.
- Agent Plugins support is "an explicit supported subset, not a claim of full conformance".

## Open questions
- `.hermes-plugin/` folder and `plugin.yaml` there [U]: docs checked say `plugin.yaml` sits at the plugin directory root.
- Name rule for `plugin.json` `name` [U].
