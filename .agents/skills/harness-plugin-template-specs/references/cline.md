# Cline (plugins)

Full docs (checked 2026-12-01):
- https://docs.cline.bot/customization/plugins - install, manifest, directories (fetched via a scraper; docs.cline.bot is not directly reachable from this session)

Applies to Cline SDK, CLI and Kanban only; NOT the VS Code or JetBrains extensions.

## Manifest
`package.json` of the repo or npm package, with a `cline` field. Docs say it "should" include it; it is not strictly required.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `cline.plugins` | recommended | array | each item is an object `{ "paths": [...], "capabilities": [...] }` or a plain string path |
| `cline.plugins[].paths` | in object form | string[] | each points to a `.ts` or `.js` file exporting an `AgentPlugin` (default or named export) |
| `cline.plugins[].capabilities` | no | string[] | examples seen: `"tools"`, `"hooks"`; full list not documented on this page [U] |

```json
{ "name": "my-cline-plugin", "version": "1.0.0",
  "cline": { "plugins": [ { "paths": ["./index.ts"], "capabilities": ["tools", "hooks"] } ] } }
```
If `cline.plugins` is absent the installer auto-discovers: standard entry points first, then a recursive scan for `.ts`/`.js` (skipping `node_modules` and `.git`).

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Plugin entry files | none fixed (auto-discovery fallback) | `cline.plugins[].paths` | explicit paths used when present |
| Global plugin store | `~/.cline/plugins/` (managed installs in `_installed/{npm,git,remote,local}/`) | - | - |
| Project plugins | `.cline/plugins/` | - | - |

Skills are not mentioned on this page [U].

## Other files
- Install: `cline plugin install <source>`; sources: file URL (single `.ts`/`.js`, `https://` only; GitHub blob and raw URLs ok), git repo (`https://github.com/owner/repo.git` or `git@github.com:owner/repo.git`, optional `@ref` suffix such as `@v1.2.0`), npm (`npm:@scope/pkg` or `--npm pkg`), local path (file or directory with package.json; copied into the store).
- Flags: `--force`, `--json`, `--cwd <path>` (installs to `<path>/.cline/plugins`).
- Git install clones, installs production dependencies, registers entry files.
- Host-provided deps: `@cline/sdk`, `@cline/core`, `@cline/agents`, `@cline/llms`, `@cline/shared`. The installer strips `@cline/*` from dependencies; declare them as optional `peerDependencies` (`"*"` plus `peerDependenciesMeta.<pkg>.optional: true`).
- Verify with `cline config` (plugin tab).
- Central `cline/marketplace` repo (PR-based) is claimed in the template AGENTS.md but not on this page [U].

## Rules and limits
- No name rule or length limit documented.
- Remote plugin file URLs must be https.

## Open questions
- Full list of valid `capabilities` values [U].
- Whether a `cline` manifest is also read from a monorepo subfolder [U].
