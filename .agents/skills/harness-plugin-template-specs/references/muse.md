# Muse

Full docs (checked 2026-12-01):
- No official Muse plugin documentation was found. Searches ("Muse coding agent plugins .muse-plugin plugin.json marketplace.json docs") returned nothing for a `.muse-plugin` format. One search hit (docs.openclaw.ai/plugins/reference/muse.md) describes an OpenClaw plugin that drives "Muse Code CLI"; it was not readable (host blocked) and says nothing about manifests per the search snippet.
- Only source: obra/superpowers v7.0.2 (commit 22f0b463e7a5):
  - https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/.muse-plugin/plugin.json
  - https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/.muse-plugin/marketplace.json

**Every fact below is [U]: it comes only from superpowers, not from Muse documentation.**

## Manifest

`.muse-plugin/plugin.json` (SP). `compat.manifestDir` in it is `.muse-plugin`, which suggests that is the manifest directory. Lookup precedence: unknown.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `schemaVersion` | [U] | number | `1` |
| `name` | [U] | string | `superpowers` |
| `displayName` | [U] | string | |
| `version` | [U] | string | semver |
| `description` | [U] | string | |
| `compat.source` | [U] | string | `"native"` |
| `compat.manifestDir` | [U] | string | `".muse-plugin"` |
| `capabilities.skills[]` | [U] | `{id, path}` | `id` = skill name; `path` = `skills/<name>/SKILL.md` (repo-relative, no leading `./`) |
| `capabilities.commands[]` | [U] | array | empty in SP |
| `capabilities.hooks[]` | [U] | `{id, event, command[], timeoutMs}` | SP: `{"id":"session-start","event":"SessionStart","command":["bash","hooks/session-start"],"timeoutMs":5000}` |
| `capabilities.mcpServers[]` | [U] | array | empty in SP; item shape unknown |
| `capabilities.reminders[]` | [U] | array | empty in SP; item shape unknown |

## Component paths

| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Skills | none known: skills are listed one by one | `capabilities.skills[].path` | n/a: nothing is auto-discovered as far as known [U] |
| Hooks | `hooks/<script>` | `capabilities.hooks[].command` (argv array) | [U] |

## Other files

`.muse-plugin/marketplace.json` (SP), shape: `{name, description, owner:{name,email}, plugins:[{name, description, version, source:"./", author:{name,email}}]}`. This is the Claude marketplace shape; `source: "./"` points at the repo root. Whether Muse also reads `.claude-plugin/marketplace.json` is unknown.

## Rules and limits

Name rule, icon, limits: unknown.

## Open questions

Everything: product, docs location, required fields, whether each manifest field is validated, whether skills must be listed, install command, whether Muse reads other manifests. Note the superpowers marketplace `name` is `superpowers-dev` (its dev marketplace), not the plugin name.
