# Gemini CLI

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01; fetched through a scraping proxy because the session could not resolve geminicli.com directly):
- https://geminicli.com/docs/extensions/reference - manifest, component dirs, variables
- https://geminicli.com/docs/extensions/releasing - gallery listing, git and GitHub release layout
- https://geminicli.com/docs/extensions/writing-extensions - template layout, skills, commands, context
- https://geminicli.com/docs/tools/mcp-server - MCP server config properties
- https://geminicli.com/docs/hooks/reference - hook events and schema
- https://github.com/google-gemini/gemini-cli/blob/main/packages/cli/src/config/extension-manager.ts - source: `validateName`, `loadExtensionHooks`, install directory
- https://github.com/google-gemini/gemini-cli/blob/main/packages/core/src/hooks/hookRegistry.ts - source: unknown hook event handling

Status note: the docs banner says unpaid-tier and Google One users were moved to Antigravity CLI on 2026-06-18.

## Manifest
- Location: `gemini-extension.json` in the extension root (the repo root for git installs and the gallery; the archive root for release archives). Installed extensions live in `<home>/.gemini/extensions/<name>/`.
- No other manifest name or lookup order is documented. No `$schema`.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `name` | yes | string | "lowercase or numbers and use dashes instead of underscores or spaces". "We expect this name to match the extension directory name." Used for conflict resolution and how users refer to it. |
| `version` | yes | string | Updates go by the version in the file (`gemini extensions update`); for git installs HEAD is always treated as latest. |
| `description` | no | string | Shown on geminicli.com/extensions. |
| `mcpServers` | no | object | Same shape as `settings.json` `mcpServers`; all options except `trust`. settings.json wins on a name clash. |
| `contextFileName` | no | string | Context file in the extension dir; if unset but `GEMINI.md` exists, that is loaded. |
| `excludeTools` | no | string[] | Tool names (or `run_shell_command(rm -rf)` style) removed from the model. |
| `migratedTo` | no | string URL | New repo; CLI migrates installs. |
| `plan` | no | `{directory}` | Fallback plan artifacts dir. |
| `settings` | no | `[{name, description, envVar, sensitive}]` | User-prompted values stored in the extension's `.env` (sensitive ones in keychain). Only declared `envVar`s reach the extension. |
| `themes` | no | array | Custom themes (`name`, `type: "custom"`, colour groups). |

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Commands | `commands/*.toml`; `commands/a/b.toml` is `/a:b` | none | n/a |
| Skills | `skills/<name>/SKILL.md` (auto-discovered) | none | n/a |
| Sub-agents | `agents/*.md` | none | n/a |
| Hooks | `hooks/hooks.json` ("not defined in gemini-extension.json") | none | n/a |
| Policies | `policies/*.toml` (all loaded) | none | n/a |
| Context | `GEMINI.md` | `contextFileName` | replaces default name |
| MCP servers | inline in `gemini-extension.json` | `mcpServers` | n/a |

## Other files
- MCP server entry: one transport key: `command` (stdio; with `args`, `env`, `cwd`), `url` (SSE endpoint), or `httpUrl` (streamable HTTP). Optional `headers` (for `url`/`httpUrl`), `timeout` (ms, default 600000), `trust`, `includeTools`, `excludeTools`, `authProviderType`, OAuth settings. Keep executable and arguments separate (`command` + `args`). The template's remote-server output (`httpUrl`) matches this.
- Variables: `${extensionPath}`, `${workspacePath}`, `${/}` (path separator). Substituted in `gemini-extension.json` and `hooks/hooks.json`. There is no persistent-data variable.
- Hooks schema is Gemini's own: configured as `hooks` object by event name; events are `BeforeTool`, `AfterTool`, `BeforeAgent`, `AfterAgent`, `BeforeModel`, `BeforeToolSelection`, `AfterModel`, `SessionStart`, `SessionEnd`, `Notification`, `PreCompress`. Group shape `{matcher?, sequential?, hooks:[{type:"command", command, name?, timeout (ms, default 60000)}]}`. Claude event names such as `PreToolUse` are not listed. In an extension, `hooks/hooks.json` must have a top-level `hooks` object (as Claude's does), else it is skipped with a debug warning; an event name Gemini does not know (`PreToolUse`, `PostToolUse`, `Stop`...) is skipped with a user-visible warning `Invalid hook event name`, not an error (source: extension-manager.ts, hookRegistry.ts).
- Install: `gemini extensions install <github-url-or-path> [--ref <ref>] [--auto-update] [--pre-release]`; copy at install time, `gemini extensions update` pulls. `gemini extensions link <path>` for development. `gemini extensions new <path> [template]`.
- Gallery (https://geminicli.com/extensions/browse/): public GitHub repo, repo topic `gemini-cli-extension`, `gemini-extension.json` at the absolute root of the repo or release archive; crawled daily, listed if it passes validation.
- GitHub Releases: CLI checks the Latest release; custom archives named `{platform}.{arch}.{name}.{tar.gz|zip}` (platform `darwin|linux|win32`, arch `x64|arm64`), manifest at archive root.
- Conflict handling: extension commands have lowest precedence; on a clash they are prefixed `/<extension>.<cmd>`.

## Rules and limits
- Name: docs say lowercase letters, digits, dashes, and "we expect this name to match the extension directory name". Source enforces only `^[a-zA-Z0-9-]+$` (uppercase passes, underscore and dots throw `Invalid extension name`); no folder-name check. An install copies to `~/.gemini/extensions/<name>/` from the manifest `name`, so a mismatch with the repo name is harmless (source: extension-manager.ts `validateName`, `ExtensionStorage`).
- No icon field exists in the manifest.
- Extensions do not inherit the shell environment, only safe variables plus declared `settings` `envVar`s.

## Open questions
- `gemini-extension.json` field `type` for MCP entries is not documented; template omits it.
- Whether the gallery validation rejects names that differ from the repo name is not stated [U] (extension reference and releasing pages checked; the gallery crawler is not in the public docs).
- Whether a Claude-schema `hooks/hooks.json` is harmless on the other Gemini surfaces (Antigravity CLI migration) is untested; only the Gemini CLI source was read.
