# Amp (plugins)

Full docs (checked 2026-12-01):
- https://ampcode.com/docs/customize/plugins - plugin locations, install, directory plugins, bundled skills (fetched via a scraper; ampcode.com is not directly reachable from this session)
- Amp manual page on agent skills: NOT retrieved (the manual URL redirected to the docs intro); skill discovery outside plugins is [U]

## Manifest
No manifest file. A plugin is a TypeScript or JavaScript module whose entry file default-exports a function taking a `PluginAPI`. No package.json key is documented.

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Single-file plugin | `<location>/<name>.ts` or `.js` | none | n/a |
| Directory plugin | `<location>/<plugin-name>/index.ts` or `index.js` (`index.ts` wins if both) | none | n/a |
| Bundled skills | convention `<plugin-dir>/skills/<skill>/SKILL.md` | none: registered in code with `registerSkill({path})` | Amp does NOT scan `skills/` automatically |

Plugin locations: project `.amp/plugins/`; system `$XDG_CONFIG_HOME/amp/plugins/` (else `~/.config/amp/plugins/` on macOS/Linux, `%USERPROFILE%\.config\amp\plugins\` on Windows); personal and workspace plugins live in hosted plugin repositories managed in the Amp web settings. Same-name precedence: project, system, personal, workspace.

## Other files
- Install: `amp plugins add <url>` installs a single-file plugin from a URL for all projects on the machine; `--target workspace` installs into the current project's `.amp/plugins/` instead (flag name is "workspace" but the docs say it targets the project directory).
- Other commands: `amp plugins repositories`, `amp plugins import`, `amp plugins update`, `amp clone user-plugins`, `amp clone workspace-plugins`.
- Skill registration details: path is relative to the plugin directory and must name a directory containing `SKILL.md`; the skill's frontmatter `name` must match its directory name; Amp lists it as `<plugin>:<skill>` (example `deploy-status:deploy-guide`). Single-file plugins can register only skills written under the plugin cache directory (absolute paths outside it are rejected).
- Package for types: `@ampcode/plugin`.

## Rules and limits
Hosted (personal/workspace) repository limits (not applied to project or system plugins): 50 plugins per repo; 500 files per directory plugin; 10 MiB per file; 25 MiB per plugin; 25 MiB per repo. A plugin over a limit silently does not load.

## Open questions
- `amp plugins add` takes a URL for a single-file plugin; installing a whole git repo directory plugin is not documented [U].
- Where Amp finds standalone (non-plugin) skills, and whether `amp skill add <repo>` exists: manual not retrieved [U].
- Plugin name rule: none documented.
