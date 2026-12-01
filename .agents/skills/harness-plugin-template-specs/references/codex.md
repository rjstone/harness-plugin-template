# OpenAI Codex plugins

Full docs (checked 2026-12-01; fetched via a scraping proxy because direct fetch was blocked):
- https://developers.openai.com/plugins/build/plugins - packaging, structure, marketplace file, hooks
- https://developers.openai.com/plugins/deploy/submission - manifest field limits for submission ("Automatically provide submission and review information"); fetched through a summarising query, so exact wording [U]

## Manifest
- New packages: root `plugin.json` in Agent Plugins format (portable entry point). OpenAI also accepts legacy and Claude-compatible manifests.
- `.codex-plugin/plugin.json` is an optional compatibility fallback: used for OpenAI settings only when `extensions["com.openai"]` is absent from the root manifest.
- When `extensions["com.openai"]` is an object it REPLACES the whole `.codex-plugin/plugin.json` overlay (no merge). Root identity (`name`, `version`, `description`) and portable components stay canonical either way.
- Keep only `plugin.json` inside `.codex-plugin/`; hooks, `.app.json` and other resources stay at the plugin root.
- Plugin name: stable kebab-case; used as plugin id and component namespace.

Portable fields: see agent-plugins.md. OpenAI-specific, in `extensions["com.openai"]`:

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `interface.displayName` | submission: yes | string | <= 30 chars |
| `interface.shortDescription` | submission: yes | string | <= 30 chars |
| `interface.longDescription` | submission: yes | string | <= 4000 chars |
| `interface.category` | submission: yes | string | dashboard category title, e.g. Productivity, Developer Tools |
| `interface.developerName` | no (in docs example) | string | |
| `interface.capabilities` | optional (Agent Plugins); required in Codex format | string[] | <= 20 items, <= 120 chars each; `[]` allowed |
| `interface.defaultPrompt` | no | string or string[] | up to 3, <= 128 chars each |
| `interface.brandColor` | no | `#RRGGBB` | >= 2:1 contrast on white |
| `interface.websiteURL`, `privacyPolicyURL`, `termsOfServiceURL` | no | URL | |
| `interface.composerIcon` | required in Codex format | `./` path | |
| `interface.logo` | required in Codex format; primary icon for submission | `./` path | |
| `hooks` | no | path, path[], inline object, or inline object[] | explicit value replaces default discovery |
| `apps` | no | `./.app.json` | registered MCP server mappings only |
| `onboardingSkill` | no | `./skills/<n>/SKILL.md` | must be an included skill |

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/` | none for portable; `skills` in Codex-format manifest | n/a |
| MCP | root `mcp.json` (portable); `.mcp.json` via `mcpServers` field in Codex format | none / `mcpServers` | n/a |
| Hooks | `hooks/hooks.json` | `extensions["com.openai"].hooks` | explicit value REPLACES default discovery |
| Assets | `assets/` (recommended for icons) | paths in `interface` | n/a |

## Other files
- Hooks: Codex discovers `hooks/hooks.json` by default when the selected extension/overlay does not define `hooks`. Hook file shape: `{"hooks": {"<Event>": [{"hooks": [{"type":"command","command":"..."}]}]}}` (Codex/Claude-like). Hook paths start `./`, stay inside root. Hook commands get env `PLUGIN_ROOT`, `PLUGIN_DATA`, plus `CLAUDE_PLUGIN_ROOT`/`CLAUDE_PLUGIN_DATA`. Hooks are only supported for plugins installed manually in Codex desktop, are skipped until the user reviews and trusts them, and plugins with hooks cannot be submitted to the public directory.
- `mcp.json`: Agent Plugins schema; per-server OpenAI settings go in `mcpServers.<n>.extensions["com.openai"]` (e.g. `auth`).
- Marketplace (one-plugin repo): `$REPO_ROOT/.agents/plugins/marketplace.json`; `$REPO_ROOT/.claude-plugin/marketplace.json` is read as "legacy-compatible". Personal: `~/.agents/plugins/marketplace.json`.
```json
{ "name": "mkt", "interface": {"displayName": "Title"},
  "plugins": [{ "name": "p", "source": {"source":"local","path":"./"},
    "policy": {"installation":"AVAILABLE","authentication":"ON_INSTALL"}, "category": "Productivity" }] }
```
  Every entry must have `policy.installation` (AVAILABLE, INSTALLED_BY_DEFAULT, NOT_AVAILABLE), `policy.authentication` and `category`. `source.path` starts `./`, relative to marketplace root, inside it. Other sources: `url` (plugin at repo root), `git-subdir` (`url` + `path`), `npm`; git sources take `ref` or `sha`. An unresolvable entry is skipped, not fatal.
- Add: `codex plugin marketplace add owner/repo` (`--ref`, repeatable `--sparse PATH`).
- Installed copies go to `~/.codex/plugins/cache/<marketplace>/<plugin>/<version>/`.

## Rules and limits
- Icon/logo (submission): PNG, JPEG, WebP or SVG; <= 5 MiB each; square, >= 48x48 px; raster <= 4096 px per side; SVG needs square dimensions or viewBox >= 48.
- `./`-prefixed, plugin-relative paths for everything in `extensions["com.openai"]`.
- Plugin ZIPs with `apps`/`.app.json` or hooks cannot currently be submitted.

## Open questions
- Whether `hooks: {}` (empty inline object) counts as an explicit value that suppresses `hooks/hooks.json` discovery: docs say an explicit value (path, array, inline object) replaces discovery but do not show an empty object [U].
- Whether `.claude-plugin/marketplace.json` entries lacking `policy`/`category` load in Codex: docs say entries "always" need them but only for the native format [U].
- Submission limits apply to publishing, not to local/marketplace installs.
