# Agent Skills spec and `npx skills`

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01):
- https://agentskills.io/specification - SKILL.md format (fetched).
- https://raw.githubusercontent.com/vercel-labs/skills/main/docs/creating-skills.md - `npx skills` discovery, `metadata.internal`, `skills.sh.json` (fetched).
- https://raw.githubusercontent.com/vercel-labs/skills/main/docs/agents.md - per-agent install paths (fetched).
- https://skills.sh/schemas/skills.sh.schema.json - JSON Schema of `skills.sh.json` (fetched).
- https://skills.sh/docs - skills.sh docs: telemetry-based ranking, badge, packs; no mention of `skills.sh.json` (fetched).
- https://agent-plugins.org/specification - section 7.1: plugin skill discovery (fetched).
- https://github.com/vercel-labs/skills (README, fetched): `npx skills add <owner>/<repo>`, `--skill`, `-a <agent>`, `-g`, `--rename`, `--full-depth`, `skills-lock.json`; telemetry off with `DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1`.

## Manifest (SKILL.md frontmatter)

One file per skill: `<skill-name>/SKILL.md`, YAML frontmatter then Markdown.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `name` | yes | string | 1-64 chars; unicode lowercase alphanumerics and `-`; no leading/trailing `-`; no `--`; must equal the parent directory name |
| `description` | yes | string | 1-1024 chars, non-empty; say what it does and when to use it |
| `license` | no | string | licence name or bundled licence file name |
| `compatibility` | no | string | 1-500 chars; environment requirements |
| `metadata` | no | map string to string | arbitrary; use unique key names |
| `allowed-tools` | no | string | space-separated pre-approved tools; experimental |

`npx skills` (creating-skills.md): required `name` and `description` only ("lowercase, hyphens allowed"); optional `metadata.internal: true` (or `"true"`/`"1"`) hides the skill unless `INSTALL_INTERNAL_SKILLS=1`.

## Component paths

| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skill folder | `<name>/` containing `SKILL.md` | - | - |
| Scripts | `scripts/` (optional, convention) | - | - |
| References | `references/` (optional; e.g. `REFERENCE.md`, `FORMS.md`) | - | - |
| Assets | `assets/` (optional) | - | - |

Any other files or folders are allowed. Keep references one level deep from SKILL.md; keep SKILL.md under 500 lines and about 5000 tokens (recommended, not enforced).

## `npx skills` discovery (vercel-labs/skills)

Searched in a repo, each container walked up to 3 levels deep (`skills/<name>`, `skills/<cat>/<name>`, `skills/<cat>/<cat>/<name>`); a shallower SKILL.md shadows deeper ones; `--full-depth` also finds SKILL.md outside these folders:
- repo root (if it has `SKILL.md`)
- `skills/`, `skills/.curated/`, `skills/.experimental/`, `skills/.system/`
- about 50 agent folders: `.agents/skills/`, `.claude/skills/`, `.augment/skills/`, `.devin/skills/`, `.goose/skills/`, `.junie/skills/`, `.kiro/skills/`, `.qwen/skills/`, `.roo/skills/`, `.windsurf/skills/`, `.hermes/skills/`, and others (full list in creating-skills.md)
- plugin manifests: if `.claude-plugin/marketplace.json` or `.claude-plugin/plugin.json` exists, skill paths they declare (`plugins[].skills[]`, `metadata.pluginRoot`) are also discovered, at any depth
- `paths` in `skills.sh.json`
- if nothing is found, a recursive search runs

Duplicate names: the first one found is kept. Install target: project `.agents/skills/` (or the agent's own dir, e.g. `.claude/skills/`); global with `-g`. Kimi Code CLI, Codex, Cline, Pi, Warp, Zed use `.agents/skills/` / `~/.agents/skills/`.

## Other files: `skills.sh.json` (repo root, optional)

Schema `https://skills.sh/schemas/skills.sh.schema.json`; `additionalProperties: false`; at least one of `groupings` or `paths` required.

| Field | Type | Limits |
|---|---|---|
| `$schema` | uri string | |
| `schema` | uri string | legacy; prefer `$schema` |
| `notGrouped` | `"top"` or `"bottom"` | default `bottom`: where ungrouped skills go |
| `groupings[]` | `{title, description?, skills[]}` | 1-50 groups; `title` 1-120 chars; `description` max 500; `skills` 1-500 items, each a skill name or slug, 1-120 chars |
| `paths[]` | string[] | unique; each matches `^\./[^\\]+$`; container dirs searched like `skills/`; repo root itself ignored |

## Rules and limits

See the `name`/`description` rows above. The spec has no reserved names; the validator is `skills-ref validate ./my-skill`.

## Open questions

Re-verified 2026-12-01:

- Does skills.sh re-read `skills.sh.json` on install? Not documented [U]. https://skills.sh/docs describes only anonymous install telemetry feeding the leaderboard, the badge and packs; the CLI docs (creating-skills.md) describe `skills.sh.json` only for `paths`, read by the CLI at install time; its `groupings` are read by the site (schema), but no page says when or how the site fetches the file. The template's claim "skills.sh re-reads the file when someone installs with telemetry on" is unconfirmed.
- Nested `SKILL.md`: the Agent Skills spec has no such rule (it only advises keeping file references one level deep). The Agent Plugins 1.0.0 spec does: plugin discovery treats each immediate child of `skills/` with a `SKILL.md` as a skill and "Clients MUST NOT recursively search deeper descendants" (https://agent-plugins.org/specification, 7.1). `npx skills` is the opposite: it walks `skills/` up to 3 levels deep. So "no nesting" is a rule for Agent Plugins clients, not for Agent Skills or `npx skills`.
- A description starting "Use when": required nowhere. The Agent Skills spec only says the description should say what the skill does and when to use it (its good example says "Use when working with PDF documents ..."); `npx skills` requires only a non-empty `description`. It is house style (template content check), not a spec rule.
- The spec says `name` may contain unicode lowercase alphanumerics; `npx skills` only says "lowercase, hyphens allowed".
