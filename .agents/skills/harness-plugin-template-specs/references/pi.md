# Pi coding agent

Full docs (checked 2026-12-01):
- https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/packages.md (fetched via raw.githubusercontent.com; summarised by the fetch tool, not verbatim) - packages, manifest, install, filtering
- https://pi.dev/packages - gallery: UNREACHABLE from this session (host not allowed); gallery claims are [U]

## Manifest
A Pi package is a directory or npm package. The manifest is the `pi` key in `package.json`; it is optional.

| Field | Req | Type / format | Notes |
|---|---|---|---|
| `pi.extensions` | no | string[] | paths relative to package root; globs and exclusions allowed |
| `pi.skills` | no | string[] | same |
| `pi.prompts` | no | string[] | same |
| `pi.themes` | no | string[] | same |
| `pi.image`, `pi.video` | no | string (gallery preview) | exact format not captured [U] |
| `pi.changelogPath` | no | string | file inside the package; `""` disables |
| `keywords` contains `pi-package` | for gallery | string | makes an npm package eligible for the gallery |

## Component paths
| Component | Default path | Manifest field | Adds or replaces |
|---|---|---|---|
| Extensions | `extensions/` | `pi.extensions` | explicit list defines what loads (filters can only narrow what the manifest declares) [U on exact replace-vs-add semantics] |
| Skills | `skills/` | `pi.skills` | same |
| Prompts | `prompts/` | `pi.prompts` | same |
| Themes | `themes/` | `pi.themes` | same |

Without a `pi` key, the four conventional folders are discovered. Dot-prefixed or symlinked resource roots (for example `.pi/extensions/`) are not found by glob traversal and must be listed directly in the manifest.

## Other files
- Install forms: `pi install npm:@x/y@1.0.0`, `pi install git:github.com/x/y@v1`, a plain URL (treated as git), a local path. Versioned npm specs and git refs are pinned (updates skip them). `pi -e <pkg>` tries a package for one run without saving.
- Settings: global installs go to `~/.pi/agent/settings.json` (`packages` array); `--local`/`-l` writes `.pi/settings.json`, which Pi reads only after project trust is granted.
- `packages` entries may be objects `{ "source": ..., "extensions": [...], "skills": [...], "prompts": [...], "themes": [...] }`. Omitted filter = load everything the package allows; `[]` = none; `!pattern` excludes globs; `+path` / `-path` include/exclude one exact path.
- Identity: npm packages by package name, git by repo URL without ref, local by resolved absolute path (prevents double loading).

## Rules and limits
- Host-provided packages: `@earendil-works/pi-ai`, `@earendil-works/pi-agent-core`, `@earendil-works/pi-coding-agent`, `@earendil-works/pi-tui`, `typebox`. Declare them in `peerDependencies` with range `"*"`; never in `dependencies` (duplicate classes/registries). Runtime imports go in `dependencies`.
- No package-name rule is documented.

## Open questions
- Gallery requirements beyond the `pi-package` keyword (pi.dev unreachable) [U].
- Whether a manifest list replaces or adds to the conventional folders (the docs summary says conventional discovery applies "without a manifest") [U].
- The fetch tool summarised the page; exact field type for `pi.image`/`pi.video` not captured [U].
