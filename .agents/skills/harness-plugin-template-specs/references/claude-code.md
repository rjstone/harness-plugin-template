# Claude Code

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01; CLI 2.1.333 used for `claude plugin validate`):
- https://code.claude.com/docs/en/plugins-reference (redirects to plugins/manifest-reference) - plugin.json fields, path rules, variables, standard layout
- https://code.claude.com/docs/en/plugins/marketplace-reference.md - marketplace.json fields, sources, strict mode, validation messages
- https://code.claude.com/docs/en/plugin-marketplaces (create-marketplace) - building and validating a marketplace
- https://code.claude.com/docs/en/plugins/components.md - default component folders, .mcp.json, hooks.json shape
- https://code.claude.com/docs/en/plugins/publish.md - one-plugin repo marketplace (`source: "./"`)
- https://claude.com/docs/plugins/pre-submission-checklist - what the directory profile and portal check
- https://code.claude.com/docs/en/mcp.md - plugin MCP server types and variable expansion

## Manifest
- `.claude-plugin/plugin.json` under the plugin root. The manifest is optional (without it, components load from the standard layout and the name comes from the marketplace entry). Everything else lives at the plugin root, never inside `.claude-plugin/`.
- Top-level unknown keys are stripped (validator warns). Unknown keys inside `userConfig`, `channels`, `lspServers`, `monitors` entries are errors.
- Paths in the manifest: relative to plugin root, must start with `./` (`skills` also accepts `"."`), must exist, must not contain `..`.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `name` | yes | string | Non-empty; no spaces, `@`, `:`, path separators, control or bidi chars; kebab-case advised (validator warns otherwise). Namespaces every component (`name:skill`). See reserved names below |
| `displayName` | no | string | UI label; spaces and caps allowed. Marketplace-entry `displayName` wins |
| `version` | no | string (not checked as semver) | Setting it pins users to it until changed. Manifest `version` beats entry `version` (validator warns if both differ). Validator warns when missing |
| `description` | no | string | Validator warns when missing |
| `author` | no | `{name (req), email?, url?}` | Validator warns when missing |
| `homepage` | no | URL string | Must parse as a URL |
| `repository` | no | string | Not validated |
| `license` | no | SPDX string | |
| `keywords` | no | string[] | |
| `icon` | no | string, path to image in plugin (e.g. `./logo.png`) | Documented as read only by Anthropic's directory listing; Claude Code ignores it at load time. Set only in plugin.json, never in a marketplace entry (validator reports unknown field there) |
| `documentationUrl`, `supportUrl`, `privacyPolicyUrl`, `termsOfServiceUrl` | no | `https://` URL | Directory listing only; ignored at load |
| `defaultEnabled` | no | boolean, default true | Entry value overrides |
| `dependencies` | no | array of `"name"`, `"name@mkt"` or `{name, marketplace, version}` | |
| `engines` | no | `{"claude-code": "<semver range>"}` | Needs CC >= 2.1.323; versions 2.0.15-2.1.75 reject manifest containing it |
| `network` | no | `{hosts: [...]}` | Informational, CC >= 2.1.328 |
| `userConfig` | no | map of option key to `{type, title, description, required?, default?, options?, multiple?, sensitive?, min?, max?}` | Strict object. Reference as `${user_config.KEY}` |
| `channels` | no | array of `{server, displayName?, userConfig?}` | |
| `metadata` | no | free-form object | Not read |
| `$schema` | no | string | Ignored at load |
| `types` | no | path to `.d.ts` | For mods |
| `experimental` | no | `{themes, monitors, evals}` | Top-level `themes`/`monitors` still load with a warning |
| component keys | no | see next table | |

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/<name>/SKILL.md` | `skills` (path or array of dirs; `"."` = root) | Adds. A root `SKILL.md` with no `skills/` and no `skills` key loads as one skill |
| Commands | `commands/*.md` (subdirs add `:` segments) | `commands` (path, array, or map name to `{source|content, description, argumentHint, model, allowedTools}`) | Replaces |
| Agents | `agents/*.md` (recursive; subfolder joins name with `:`) | `agents` (file paths only, no dirs) | Replaces |
| Hooks | `hooks/hooks.json` | `hooks` (path, inline event map, or array) | Merges with default file. Do not list `hooks/hooks.json` in `hooks` (warning) |
| MCP servers | `.mcp.json` at root | `mcpServers` (path, `.mcpb`/`.dxt`, inline map, array) | Merges; later same-name server replaces earlier |
| LSP servers | `.lsp.json` (map of name to config, no wrapper) | `lspServers` | Merges |
| Output styles | `output-styles/` | `outputStyles` | Replaces |
| Workflows | `workflows/*.js` | `workflows` | Replaces |
| Themes | `themes/*.json` | `experimental.themes` | Replaces |
| Monitors | `monitors/monitors.json` | `experimental.monitors` | Replaces |
| Executables | `bin/` (on Bash PATH) | none | claude.ai and Cowork do not install a plugin with a top-level `bin/` |
| Rules / assets / icon | none | none | No documented default; icon is the `icon` field only |

If a manifest key that "replaces" is set while the default folder exists, the folder is ignored and `claude plugin list` warns.

## Other files
- **MCP file**: `.mcp.json`, docs always show the wrapper `{"mcpServers": {"name": {...}}}`; components page says the wrapper may be omitted (servers at top level). Server types: stdio (default when no `type`; `command`, `args`, `env`), `http` (`streamable-http` accepted as alias), `sse` (deprecated), `ws`. A remote entry with no `type` is an error. Server name shows as `plugin:<plugin>:<server>`.
- **Hooks file**: `hooks/hooks.json` with a top-level `"hooks"` wrapper (Claude/settings.json schema). A file without the wrapper fails to load.
- **Variables**: `${CLAUDE_PLUGIN_ROOT}` (install dir; changes on update, do not store state), `${CLAUDE_PLUGIN_DATA}` (`~/.claude/plugins/data/<id>/`, survives updates), `${CLAUDE_PROJECT_DIR}`, `${user_config.KEY}`. Resolve in hook `command`/`args`, MCP `command`/`args`/`env` (stdio) and `url`/`headers`/`headersHelper` (remote), LSP fields, and skill/command/agent Markdown bodies. Not in the Bash tool environment. MCP files also expand `${VAR}` and `${VAR:-default}` from the shell env.
- **Marketplace (one-plugin repo)**: `.claude-plugin/marketplace.json` beside plugin.json.
  Minimal valid shape from publish.md: `{"name": "...", "owner": {"name": "..."}, "plugins": [{"name": "<same as plugin.json>", "source": "./"}]}`.

| marketplace.json field | Req | Notes |
|---|---|---|
| `name` | yes | Letters, digits, `.`, `_`, `-`; start alnum; no `..`. Must not be a reserved name (see marketplace-reference "Reserved names"), must not start `claudeai-` |
| `owner` | yes | `{name (req), email?, url?}` |
| `plugins` | yes | Array; each entry validated alone |
| `description`, `version`, `metadata.{description,version,pluginRoot}` | no | Validator warns if description missing |
| `forceRemoveDeletedPlugins`, `allowCrossMarketplaceDependenciesOn`, `renames`, `$schema` | no | |
| entry `name` | yes | Letters, digits, `.`, `_`, `-`; start alnum; no duplicates; must equal plugin.json `name` (install id `entry@marketplace`) |
| entry `source` | yes | `"./"` or `"."` = marketplace root; must start `./`; no `..` |
| entry `description`, `version`, `category`, `tags`, `strict` (default true), `defaultEnabled`, `displayName`, `dependencies`, `engines`, `relevance`, `metadata` | no | Entry also accepts any plugin.json field except the directory listing fields (`icon`, `*Url`), which validate as unknown there |

With `source: "./"` and a `plugin.json` present, strict mode true: plugin.json is authoritative; entry component fields append to it. Plugin at repo root: all git submodules are fetched if any root component dir or config path points into one (CC >= 2.1.295). Marketplace-root `source` entries that list `skills` subdirs load only those.

## Rules and limits
- **Plugin name** (validator `claude plugin validate`): error if starts with `claude-`, `anthropic-`, `anthropics-`, `cc-plugin-`; error if exactly `claude`, `anthropic`, `anthropics`, `claude-code`, `claude-mods`; error if `official` appears beside `claude`/`anthropic`; warning if `claude`/`anthropic`/`anthropics` appears as a whole word elsewhere (e.g. `mcp-for-claude`). Non-kebab-case is a warning.
- **Directory profile** (`claude plugin validate . --profile directory`, exit 1 on directory-refusable findings; `--strict` also fails on warnings). Local run covers checks such as README presence. The portal's full list (pre-submission checklist): plugin folder contains `.claude-plugin/plugin.json`; name lowercase letters/digits/hyphens, up to 64 chars, start and end alnum (non-ASCII blocks, other breaks warn); README of >= 40 words (code block words excluded) in plugin folder; a `LICENSE` file or `license` field; every non-image/font file < 256 KiB; <= 512 files; only text, SVG, PNG/JPEG/GIF/WebP and fonts (other binaries held for review); every file < 5 MiB; no `.DS_Store` etc; no symlinks, submodules or LFS pointers; every `npx`/`uvx`/`pipx run`/`uv run` package pinned to an exact version (blocks); no `.npmrc`-style registry file with a launcher; no secrets (use `userConfig` `sensitive: true`); remote MCP servers need `type` of `http`/`sse`/`ws` and an absolute `https://`/`wss://` URL (or `${user_config.KEY}`); hook/MCP command paths written as `${CLAUDE_PLUGIN_ROOT}/...` only; `hooks/hooks.json` valid JSON with top-level `hooks`; skill/command/agent frontmatter valid YAML with `description` a single text value; exact folder spelling (`hooks/`, `skills/`, `SKILL.md`); `description`, `author`, `version` set (warning).
- **Root `CLAUDE.md`** in a plugin is not loaded; validator warns `CLAUDE.md at the plugin root is not loaded as project context`.
- **Icon**: the only documented mechanism is the `icon` field in plugin.json (path to image inside plugin; directory listing only). No size, format or default-location rule is documented. A `.claude-plugin/icon.png` auto-discovery is not documented [U] (manifest-reference says `icon` is "Icon for the plugin's listing in Anthropic's directory. Claude Code doesn't read it"; no page names `.claude-plugin/icon.png`).

## Open questions
- `.claude-plugin/icon.png` found "by itself" (template AGENTS.md/generate.ts comment) is not in any primary doc fetched or searched (re-checked 2026-12-01) [U]. The documented route is `"icon": "./path.png"` in plugin.json. No doc covers a claude.ai / Agent SDK marketplace sync warning about or stripping `icon` [U]. The manifest-reference note says only that `claude plugin validate` stops reporting `icon` and the four `*Url` fields as unknown on Claude Code >= 2.1.281 and earlier versions print an `Unknown field` warning, so an SDK bundling an older CLI would plausibly warn.
- Whether `skills/index.json` (opencode catalog) or other extra files under `skills/` affect Claude: docs say each skill is a `<name>/SKILL.md` folder; a stray file in `skills/` is not mentioned.
- Directory-portal rules beyond the CLI (name uniqueness, security scan) cannot be run locally.
- Local check on the template at main: `claude plugin validate .` and `--profile directory` both pass; only advice: README should include a line `/plugin install <name> --marketplace <owner>/<repo>`.
