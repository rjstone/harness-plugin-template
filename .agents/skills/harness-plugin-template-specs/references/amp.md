# Amp (plugins)

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01):
- https://ampcode.com/docs/customize/plugins - plugin locations, install, directory plugins, bundled skills (read as Markdown via https://ampcode.com/docs/markdown/customize/plugins)
- https://ampcode.com/docs/customize/skills - skill locations, precedence, `amp skill add` (Markdown: https://ampcode.com/docs/markdown/customize/skills)
- https://ampcode.com/llms.txt - index of the docs pages

## Manifest
No manifest file. A plugin is a TypeScript or JavaScript module whose entry file default-exports a function taking a `PluginAPI`. No package.json key is documented.

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Single-file plugin | `<location>/<name>.ts` or `.js` | none | n/a |
| Directory plugin | `<location>/<plugin-name>/index.ts` or `index.js` (`index.ts` wins if both) | none | n/a |
| Bundled skills | convention `<plugin-dir>/skills/<skill>/SKILL.md` | none: registered in code with `registerSkill({path})` | Amp does NOT scan `skills/` automatically |

Plugin locations: project `.amp/plugins/`; system `$XDG_CONFIG_HOME/amp/plugins/` (else `~/.config/amp/plugins/` on macOS/Linux, `%USERPROFILE%\.config\amp\plugins\` on Windows); personal and workspace plugins live in hosted plugin repositories managed in the Amp web settings. Same-name precedence: project, system, personal, workspace.

## Skills outside plugins
Amp discovers standalone skills (docs/customize/skills). First skill with a given frontmatter `name` wins; order: `~/.config/agents/skills/`, `~/.agents/skills/`, `~/.config/amp/skills/`, project `.agents/skills/` (cwd and parent directories), project `.claude/skills/`, `~/.claude/skills/`, `~/.claude/plugins/cache/`, directories in the `amp.skills.path` setting, personal skills repository, workspace skills repository, official skills. Local roots are searched recursively up to five directories deep; the directory holding `SKILL.md` is the skill. `.amp/skills/` is NOT in the list. A repo-root `skills/` folder is not discovered; `amp skill add <GitHub repo, Git URL or local path>` installs skills (project `.agents/skills/`, or `--global` to `~/.config/agents/skills/`). Hosted skills repositories: each skill in an immediate child directory of the repo root, directory name = `name`, at most 200 skills per repo.

## Other files
- Install: `amp plugins add <url>` installs a single-file plugin from a URL for all projects on the machine (the docs describe only the single-file case; installing a whole repo is not documented); `--target workspace` installs into the current project's `.amp/plugins/` instead (flag name is "workspace" but the docs say it targets the project directory).
- Other commands: `amp plugins repositories`, `amp plugins import`, `amp plugins update`, `amp clone user-plugins`, `amp clone workspace-plugins`.
- Skill registration details: path is relative to the plugin directory and must name a directory containing `SKILL.md`; the skill's frontmatter `name` must match its directory name; Amp lists it as `<plugin>:<skill>` (example `deploy-status:deploy-guide`). Single-file plugins can register only skills written under the plugin cache directory (absolute paths outside it are rejected).
- Package for types: `@ampcode/plugin`.

## Rules and limits
Hosted (personal/workspace) repository limits (not applied to project or system plugins): 50 plugins per repo; 500 files per directory plugin; 10 MiB per file; 25 MiB per plugin; 25 MiB per repo. A plugin over a limit silently does not load.

## Open questions
- `amp plugins add` takes a URL for a single-file plugin; installing a whole git repo directory plugin is not documented (re-read the docs 2026-12-01; the command is shown only as `amp plugins add <url>` for a single-file plugin) [U].
- Answered: standalone skill locations and `amp skill add <repo>` (see "Skills outside plugins").
- Plugin name rule: none documented.
