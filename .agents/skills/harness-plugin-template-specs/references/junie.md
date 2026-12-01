# JetBrains Junie CLI

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01):
- https://junie.jetbrains.com/docs/junie-cli-extensions.html - extensions, marketplaces, install scopes, storage (full page re-read; page last modified 30 November 2026). Junie calls plugins "extensions"; `/extensions` has aliases `/plugin`, `/plugins`.
- https://junie.jetbrains.com/docs/junie-cli-hooks.html - extension hooks file (full page read; "Packaging hooks in an extension")
- https://junie.jetbrains.com/docs/junie-cli-mcp-configuration.html - MCP files; names only `.junie/mcp/mcp.json` and `~/.junie/mcp/mcp.json`, nothing on extensions' MCP files
- https://github.com/JetBrains/junie-extensions - JetBrains' own marketplace repo (README, `.junie-extension/marketplace.json`); the only source for the per-extension layout and `extension.json`. Official repo, not a docs page: it shows JetBrains' own layout, not a loader contract

## Manifest
- **Marketplace** (documented): a git repo, a local directory, or a direct URL to a `marketplace.json`. Two formats in all three cases: native `.junie-extension/marketplace.json`, or Claude `.claude-plugin/marketplace.json`. For git/local sources one of these must be at the source root. Adding: `/extensions marketplace add <spec>` (spec: `owner/repo`, GitHub or any git URL, `git@...`, local path, `file:///...`, or raw `marketplace.json` URL). Which file wins when both exist is not stated [U].
- **Extension manifest** (not documented on the extensions page): in JetBrains' repo README each extension folder has `extension.json` ("name + description"); no docs page defines it or its fields, so whether it is required is unknown [U]. Whether Junie reads `.claude-plugin/plugin.json` of an extension is not stated on the docs page, but a Claude marketplace is accepted [U].

Native marketplace shape (from JetBrains' `.junie-extension/marketplace.json` in the official repo, not from the docs page; confirmed 2026-12-01):
```json
{"name": "junie-extensions", "owner": {"name": "JetBrains", "email": "..."},
 "metadata": {"description": "...", "version": "1.0.0", "homepage": "..."},
 "extensions": [{"name": "context7", "source": "./extensions/context7", "description": "...", "version": "1.0.0",
                 "author": {"name": "JetBrains"}, "category": "documentation", "homepage": "...", "keywords": ["..."]}]}
```
Note the array key is `extensions` (not `plugins`) in the native file; the Claude format uses `plugins`.

| extension.json field | Req | Notes |
|---|---|---|
| `name` | yes [U] | Only field besides description in the README layout; requirement not documented |
| `description` | yes [U] | |

## Component paths
Docs list what an extension can package: agent skills, MCP servers, subagents, custom slash commands, guidelines, hooks. Paths are documented only in fragments:

| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/<name>/SKILL.md` (junie-extensions README) | none | n/a |
| Subagents | `agents/` (README) | none | n/a |
| Guidelines | `guidelines/` (README) | none | n/a |
| MCP servers | `mcp/.mcp.json` per the junie-extensions README; a root `.mcp.json` is not mentioned anywhere [U] | none | n/a |
| Commands | not documented on fetched pages [U] | none | n/a |
| Hooks | `hooks/hooks.json` at the extension root ("Claude plugin layout") | none | n/a |
| Icon, rules | none documented | none | n/a |

## Other files
- **Hooks file**: `hooks/hooks.json`; "same schema as the hooks object in config.json, optionally wrapped as `{ "hooks": { ... } }`" (both forms accepted). Hooks only become active after the extension is installed via `/extensions` (user or project scope).
- **Variables**: `${CLAUDE_PLUGIN_ROOT}` or `${JUNIE_EXTENSION_ROOT}` expand to the installed extension cache path (stated for hooks; use elsewhere not documented [U]). No data-dir variable documented.
- **Install state**: project scope `.junie/extensions.json`; user scope `~/.junie/extensions/extensions.json`; content cached at `~/.junie/extensions/<marketplace>/<extension>/`; marketplace registry `~/.junie/extensions/marketplaces.json`; override base dir with `--extensions-default-location` or `JUNIE_EXTENSIONS_DEFAULT_LOCATION`. Local-directory marketplaces are re-copied on start when files change (`.junie-source.json` in the cache dir).
- **Install command**: `/extensions install <extension-name>` (after adding the marketplace). The built-in JetBrains marketplace is `https://github.com/JetBrains/junie-extensions`.

## Rules and limits
- No documented name pattern, length limit, icon or logo field.
- Git and URL marketplaces update only through Update in the Installed tab (never automatically).
- Whether `source: "./"` (one-plugin repo) works is not stated; samples use `./extensions/<name>` [U].

## Open questions
- Per-extension manifest: `extension.json` (JetBrains repo) vs Claude `plugin.json`; the docs page itself says neither [U].
- Precedence when both `.junie-extension/marketplace.json` and `.claude-plugin/marketplace.json` exist [U].
- Where commands live, whether MCP is read from `.mcp.json` at the extension root or `mcp/.mcp.json` [U].
