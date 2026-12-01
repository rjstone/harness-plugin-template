# Gemini CLI

Full docs (checked 2026-12-01; fetched through a scraping proxy because the session could not resolve geminicli.com directly):
- https://geminicli.com/docs/extensions/reference - manifest, component dirs, variables
- https://geminicli.com/docs/extensions/releasing - gallery listing, git and GitHub release layout
- https://geminicli.com/docs/extensions/writing-extensions - template layout, skills, commands, context
- https://geminicli.com/docs/tools/mcp-server - MCP server config properties
- https://geminicli.com/docs/hooks/reference - hook events and schema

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
- Hooks schema is Gemini's own: configured as `hooks` object by event name; events are `BeforeTool`, `AfterTool`, `BeforeAgent`, `AfterAgent`, `BeforeModel`, `BeforeToolSelection`, `AfterModel`, `SessionStart`, `SessionEnd`, `Notification`, `PreCompress`. Group shape `{matcher?, sequential?, hooks:[{type:"command", command, name?, timeout (ms, default 60000)}]}`. Claude event names such as `PreToolUse` are not listed.
- Install: `gemini extensions install <github-url-or-path> [--ref <ref>] [--auto-update] [--pre-release]`; copy at install time, `gemini extensions update` pulls. `gemini extensions link <path>` for development. `gemini extensions new <path> [template]`.
- Gallery (https://geminicli.com/extensions/browse/): public GitHub repo, repo topic `gemini-cli-extension`, `gemini-extension.json` at the absolute root of the repo or release archive; crawled daily, listed if it passes validation.
- GitHub Releases: CLI checks the Latest release; custom archives named `{platform}.{arch}.{name}.{tar.gz|zip}` (platform `darwin|linux|win32`, arch `x64|arm64`), manifest at archive root.
- Conflict handling: extension commands have lowest precedence; on a clash they are prefixed `/<extension>.<cmd>`.

## Rules and limits
- Name: lowercase letters, digits, dashes; should equal the extension directory name (a cloned or linked folder is named after the repo).
- No icon field exists in the manifest.
- Extensions do not inherit the shell environment, only safe variables plus declared `settings` `envVar`s.

## Open questions
- Whether a hooks file in Claude's schema (`PreToolUse`...) does anything in Gemini: the docs list only Gemini event names, so Claude-named events are probably ignored; only `SessionStart` shares a name [U].
- Whether `name` is enforced to equal the directory name or only "expected" (docs say "expect") [U].
- `gemini-extension.json` field `type` for MCP entries is not documented; template omits it.
- Whether the gallery validation rejects names that differ from the repo name is not stated [U].
