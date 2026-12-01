# Factory Droid

Full docs (checked 2026-12-01):
- https://docs.factory.com/harness/plugins (old URL docs.factory.ai/cli/configuration/plugins redirects here) - plugin layout, manifest, marketplaces, sources, variables. Fetched through a Firecrawl scrape: docs.factory.ai was not reachable from the session network.
- https://docs.factory.com/harness/hooks - plugin hooks file shape (read through a Firecrawl query; answer text is partly truncated, see Open questions)

## Manifest
- Native: `.factory-plugin/plugin.json`. If the plugin has a `.factory-plugin/` directory it is used unchanged and never renamed.
- Claude layout: a plugin without `.factory-plugin/` is accepted; at cache-copy time Droid renames `.claude-plugin/` to `.factory-plugin/`. A `.factory-plugin/`, `.claude-plugin/`, `agents/` or `.mcp.json` presence identifies native vs Claude layout. The source repo is not modified.
- Droid does not mention a root `plugin.json` (Agent Plugins) as a manifest location.
- Installed identity (name) comes from the marketplace entry plus marketplace name, not from plugin.json. Description and category shown while browsing come from the marketplace entry.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `name` | no (docs example has it) | string | "Source metadata for ecosystem compatibility"; installed identity comes from the marketplace entry |
| `description` | no | string | Source-level summary |
| `version` | no | string | Release metadata only; git installs track the commit hash |
| `author`, `homepage`, `repository`, `license`, `keywords` | no | `author` is `{name}`; others string / string[] | Metadata only |
| `hooks` | no | file paths and/or inline event maps | The only plugin.json field Droid actually reads; loads after `hooks/hooks.json` |

## Component paths
Keep all of these at the plugin root, not inside `.factory-plugin/`.

| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/<name>/SKILL.md` | none | n/a |
| Slash commands | `commands/<name>.md` (or executable command files) | none | n/a; `$ARGUMENTS` placeholder |
| Droids (subagents) | `droids/<name>.md` (frontmatter `name`, `description`, `model`, `tools`) | none | Claude `agents/*.md` files are merged into `droids/` at cache time; on a name clash the `droids/` file wins and the `agents/` file stays unloaded under `agents/` |
| Output styles | `output-styles/<name>.md` (frontmatter optional) | none | n/a |
| Hooks | `hooks/hooks.json`, else `hooks.json` at plugin root when no `hooks/hooks.json` | `hooks` in plugin.json | Manifest hooks load after the file |
| MCP servers | `mcp.json` at plugin root | none | Claude `.mcp.json` is copied as `mcp.json` only if the plugin has no `mcp.json` of its own (plugin's `mcp.json` wins and `.mcp.json` keeps its name). If `mcp.json` declares an Agent Plugins `$schema` and `.mcp.json` also exists, Droid loads the MCP servers from `.mcp.json` |
| Icon / assets / rules | none documented | none | n/a |

## Other files
- **MCP file**: `mcp.json`, top-level `{"mcpServers": {name: {command, args, env}}}`. Droid does not resolve relative paths against the plugin dir: use `${DROID_PLUGIN_ROOT}/...`.
- **Hooks file**: either the event map directly or wrapped in a top-level `"hooks"` key (both accepted per the hooks page). Docs example for plugins shows the unwrapped map. Commands may use exec form.
- **Variables** (each under a `DROID_` and a `CLAUDE_` name): `DROID_PLUGIN_ROOT` / `CLAUDE_PLUGIN_ROOT` (installed plugin dir), `DROID_PLUGIN_DATA` / `CLAUDE_PLUGIN_DATA` (persistent, survives updates). Braced and bare forms are substituted in skill, droid and output-style bodies and in MCP `command`, `args`, `url`; in MCP `env` and `headers` values they are resolved when the server connects. Also usable in hook commands.
- **Marketplace**: required for install. `droid plugin marketplace add <owner/repo | git URL | local path>` takes a marketplace, not a plugin; a bare plugin directory is rejected ("This doesn't appear to be a valid marketplace"). Droid reads `.factory-plugin/marketplace.json` first, then falls back to `.claude-plugin/marketplace.json`.

| marketplace.json field | Req | Notes |
|---|---|---|
| `name` | yes | Manifest metadata; registered name is derived from the source (or the `extraKnownMarketplaces` key). A local marketplace is registered under its directory name: keep folder and manifest `name` equal |
| `description`, `owner` (`{name}`) | no | |
| `plugins[].name` | yes | Plugin id within the marketplace; install id is `plugin@marketplace` |
| `plugins[].source` | yes | Relative path string (must be inside the marketplace; absolute or escaping paths rejected) or object: `url`, `git-subdir`, `npm`, or `github` (`{source:"github", repo, ref?, sha?}`) |
| `plugins[].description`, `category`, `homepage`, `tags` | no | Browsing metadata |

The docs do not state whether `"./"` (repo root) is valid as a relative source; only `./plugin-one` style subfolders are shown [U].
- Install: `droid plugin marketplace add <owner>/<repo>` then `droid plugin install <plugin>@<marketplace> --scope user|project`. Marketplace pin: `owner/repo#ref` or `@<40-char sha>`.

## Rules and limits
- No documented name pattern or length limit for plugin or skill names [U]. Marketplace-derived names append the pin (`plugins@v1.2.0`).
- Plugin IDs: `pluginName@marketplaceName`; scoped npm names allowed (split on first `@` after the first char).
- No documented icon or logo field in plugin.json or the marketplace entry.
- npm sources are installed with `--ignore-scripts`; package must ship ready files.
- Keep secrets out of `mcp.json`; use env var references.

## Open questions
- Whether a root-level `source: "./"` marketplace entry (one-plugin repo like the template) works is not stated [U].
- Whether Droid reads the template's root Agent Plugins `plugin.json` is not documented; the docs only name `.factory-plugin/` and `.claude-plugin/` [U].
- The hooks-format answer came from a summarising query, not the full page text, so "both wrapped and unwrapped accepted" is [U] beyond the example shown.
