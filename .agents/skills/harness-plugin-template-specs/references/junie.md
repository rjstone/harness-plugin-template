# JetBrains Junie CLI

Full docs (checked 2026-12-01):
- https://junie.jetbrains.com/docs/junie-cli-extensions.html - extensions, marketplaces, install scopes, storage (fetched through Firecrawl; host not reachable from the session network; page last modified 30 November 2026). Junie calls plugins "extensions"; `/extensions` has aliases `/plugin`, `/plugins`.
- https://junie.jetbrains.com/docs/junie-cli-hooks.html - extension hooks file (read through a Firecrawl query; summarised answer, not full text)
- https://github.com/JetBrains/junie-extensions - JetBrains' own marketplace repo; the only source found for the per-extension layout and `extension.json` (README + sample files; secondary, not the docs page) [U]

## Manifest
- **Marketplace** (documented): a git repo, a local directory, or a direct URL to a `marketplace.json`. Two formats in all three cases: native `.junie-extension/marketplace.json`, or Claude `.claude-plugin/marketplace.json`. For git/local sources one of these must be at the source root. Adding: `/extensions marketplace add <spec>` (spec: `owner/repo`, GitHub or any git URL, `git@...`, local path, `file:///...`, or raw `marketplace.json` URL). Which file wins when both exist is not stated [U].
- **Extension manifest** (not documented on the extensions page): in JetBrains' repo each extension folder has `extension.json` containing only `name` and `description` [U]. Whether Junie reads `.claude-plugin/plugin.json` of an extension is not stated on the docs page, but a Claude marketplace is accepted [U].

Native marketplace shape (from JetBrains' marketplace file, not from the docs page) [U]:
```json
{"name": "junie-extensions", "owner": {"name": "JetBrains", "email": "..."},
 "metadata": {"description": "...", "version": "1.0.0", "homepage": "..."},
 "extensions": [{"name": "context7", "source": "./extensions/context7", "description": "...", "version": "1.0.0",
                 "author": {"name": "JetBrains"}, "category": "documentation", "homepage": "...", "keywords": ["..."]}]}
```
Note the array key is `extensions` (not `plugins`) in the native file; the Claude format uses `plugins`.

| extension.json field | Req | Notes |
|---|---|---|
| `name` | yes [U] | Only field besides description in the sample |
| `description` | yes [U] | |

## Component paths
Docs list what an extension can package: agent skills, MCP servers, subagents, custom slash commands, guidelines, hooks. Paths are documented only in fragments:

| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/<name>/SKILL.md` (junie-extensions README) [U] | none | n/a |
| Subagents | `agents/` (README) [U] | none | n/a |
| Guidelines | `guidelines/` (README) [U] | none | n/a |
| MCP servers | `mcp/.mcp.json` in the sample repo's layout [U] | none | n/a |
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
- The hooks answer is a summarised query result, not the full page [U].
