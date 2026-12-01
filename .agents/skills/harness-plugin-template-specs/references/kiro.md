# Kiro

Full docs (checked 2026-12-01; read via Firecrawl scrape because WebFetch could not reach kiro.dev):
- https://kiro.dev/docs/powers/installation - install from catalog, GitHub/GitLab URL, local folder (page updated 2026-11-18).
- https://kiro.dev/docs/powers/create/ - authoring a power with `plugin.json` (page updated 2026-10-08).

## Manifest
Kiro supports two formats; the install flow is the same:
- Agent Plugins: root `plugin.json` (current).
- Legacy: `POWER.md` (front matter). Not covered in the pages read; format details [U].

"Each power must have a valid `plugin.json` or `POWER.md` file at its package root." Kiro reads `plugin.json` when present, otherwise `POWER.md` front matter. Precedence beyond that is stated only as this. A repo can hold several powers, each in its own directory; an install URL may point at a directory.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `$schema` | yes | string | `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json` |
| `name` | yes | string | kebab-case, no spaces |
| `version` | yes | string | semver |
| `description` | yes | string | short |
| `author` | yes | object | at least `name`; may include `email`, `url` |
| `keywords` | yes | string[] | trigger activation: when a user's message contains a keyword Kiro loads the power |
| `homepage`, `repository`, `license` | no | string | `repository` link shown only if http/https. Manifest description/author/repository/keywords replace catalog values |

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | `skills/<name>/SKILL.md` (+ optional `scripts/`, `references/`) | none documented | n/a |
| MCP | `mcp.json` at power root | none documented | n/a |

Only skills and MCP are documented for the `plugin.json` form. Agents, commands, hooks, rules, icons: not documented [U].

## Other files
- `mcp.json`: `{"$schema": "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json", "mcpServers": {"<n>": {"type": "stdio", "command", "args", "env"}}}`. Env vars written as `${VAR}`. Kiro namespaces server names on install (`power-<power>-<server>`). Agent Plugins MCP servers are managed internally, not written to `~/.kiro/settings/mcp.json`; legacy `POWER.md` servers are.
- `${PLUGIN_ROOT}` support in Kiro is not stated on these pages [U].
- Install: Powers panel > Add Custom Power > "Import power from a repository URL" (GitHub; GitLab from IDE 1.4.236; before that "Import power from GitHub") or "Import power from a folder". No-branch URL installs `main`. Self-hosted GitLab: setting `kiroAgent.powers.trustedGitLabHosts`. Uninstall: `/powers uninstall <name>` or `kiro-cli powers uninstall <name>`.

## Rules and limits
- Name: kebab-case, no spaces (no length limit stated).
- No icon field documented.
- Skills frontmatter: `name`, `description`.

## Open questions
- `POWER.md` front matter fields [U].
- Whether `version/description/author/keywords` are enforced as errors or only recommended: the create page lists them under "Required fields" ("At minimum, it requires").
- Whether extra keys (`extensions`) are tolerated [U].
