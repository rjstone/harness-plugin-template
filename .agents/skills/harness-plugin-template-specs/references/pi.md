# Pi coding agent

Full docs (checked 2026-12-01, [U] items re-verified with Crawl4AI 2026-12-01):
- https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/packages.md (read verbatim from raw.githubusercontent.com) - packages, manifest, install, filtering
- https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md - skill locations, name rules
- https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/core/package-manager.ts - source: how a `pi` manifest and conventional folders combine
- https://pi.dev/packages - gallery listing (no rules text on the page)

## Manifest
A Pi package is a directory or npm package. The manifest is the `pi` key in `package.json`; it is optional.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `pi.extensions` | no | string[] | paths relative to package root; globs and exclusions allowed |
| `pi.skills` | no | string[] | same |
| `pi.prompts` | no | string[] | same |
| `pi.themes` | no | string[] | same |
| `pi.image`, `pi.video` | no | string, a URL (gallery preview) | docs only say they "add gallery previews". Package READMEs on pi.dev say: `pi.image` PNG/JPEG/GIF/WebP, `pi.video` MP4, "URLs from package.json" [U: third-party text, no Pi doc gives the format] |
| `pi.changelogPath` | no | string | file inside the package; `""` disables |
| `keywords` contains `pi-package` | for gallery | string | makes an npm package eligible for the gallery |

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Extensions | `extensions/` | `pi.extensions` | replaces (see below) |
| Skills | `skills/` | `pi.skills` | same |
| Prompts | `prompts/` | `pi.prompts` | same |
| Themes | `themes/` | `pi.themes` | same |

Without a `pi` manifest, the four conventional folders are discovered. The manifest REPLACES conventional discovery, it does not add to it: packages.md says "Use an explicit manifest when resources live elsewhere or need filtering", and package-manager.ts `collectPackageResources` uses only the manifest entries when the manifest has any resource field (`extensions`, `skills`, `prompts`, `themes`), scanning no conventional folder at all (so a manifest with only `pi.skills` leaves `extensions/` unscanned); with a settings filter object, each type falls back to its own folder only when the manifest lacks that type. Dot-prefixed or symlinked resource roots (for example `.pi/extensions/`) are not found by glob traversal and must be listed directly in the manifest.

## Other files
- Install forms: `pi install npm:@x/y@1.0.0`, `pi install git:github.com/x/y@v1`, a plain URL (treated as git), a local path. Versioned npm specs and git refs are pinned (updates skip them). `pi -e <pkg>` tries a package for one run without saving.
- Settings: global installs go to `~/.pi/agent/settings.json` (`packages` array); `--local`/`-l` writes `.pi/settings.json`, which Pi reads only after project trust is granted.
- `packages` entries may be objects `{ "source": ..., "extensions": [...], "skills": [...], "prompts": [...], "themes": [...] }`. Omitted filter = load everything the package allows; `[]` = none; `!pattern` excludes globs; `+path` / `-path` include/exclude one exact path.
- Identity: npm packages by package name, git by repo URL without ref, local by resolved absolute path (prevents double loading).

## Rules and limits
- Host-provided packages: `@earendil-works/pi-ai`, `@earendil-works/pi-agent-core`, `@earendil-works/pi-coding-agent`, `@earendil-works/pi-tui`, `typebox`. Declare them in `peerDependencies` with range `"*"`; never in `dependencies` (duplicate classes/registries). Runtime imports go in `dependencies`.
- No package-name rule is documented.
- Skill names (skills.md): lowercase letters, numbers, hyphens, no leading, trailing or consecutive hyphen, at most 64 chars; description at most 1024. Pi also reads `~/.agents/skills/` and `.agents/skills/` (project, from cwd up to the repo root).

## Open questions
- Gallery rules: packages.md names only the `pi-package` keyword (makes an npm package eligible) and optional `pi.image`/`pi.video`; pi.dev/packages shows a listing and no further rules [U].
- Exact value format of `pi.image`/`pi.video` (see table) [U].
