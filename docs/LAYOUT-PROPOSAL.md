# Layout proposal: one plugin, every major harness

Status: **proposal** (2026-11-27). Nothing here is built yet. Decisions so far (the user,
2026-11-27): keep dev instructions in the root `AGENTS.md` and accept that Devin loads it as a
rule (conflict 5); write the generator in TypeScript. Checked against `obra/superpowers` v7.0.2
(2026-11-03), a long-lived plugin shipped to many harnesses; see "Checked against superpowers". Facts come from each harness's
official docs, read on 2026-11-27 (see "Sources" per harness in the reference section). Items
marked **[U]** were not confirmed in a primary source; items marked **[T]** need a real install
test before the template relies on them.

## Goal

A template repo for a plugin that installs, from the same repository, into every major coding
harness and through `npx skills`. The template documents the full directory tree and every
metadata file, even for parts a given plugin won't use: unused folders are listed here and in
`README.md`, not created empty.

## Principles (from the existing plugin repos)

These are already the rules in `github-ninja-plugin`, `custom-compaction-plugin`,
`opencode-plugin-template` and `plugin-marketplace`:

1. **The repo root is the plugin.** Every harness that installs from a git URL (Gemini's gallery,
   `pi install git:`, `opencode plugin add github:`, `amp plugins add`, `cline plugin install`,
   Kiro, Devin, `npx skills add`) handles a root plugin best. Gemini's gallery requires the
   manifest at the repo root.
2. **Harness-neutral content lives once, at the root**: `skills/`, `agents/`, `assets/`. No
   per-harness copies, no symlinks (Windows needs admin rights for them).
3. **Harness-specific metadata goes where that harness looks**: a dot-folder
   (`.claude-plugin/`, `.cursor-plugin/`, ...), a root file (`gemini-extension.json`), or a
   reverse-domain folder (`com.github.copilot/`).
4. **Code that only one harness can run goes where that harness loads it from the repo root**
   when it can (`.opencode/plugins/`, `.pi/extensions/`, `.hermes-plugin/`, as superpowers
   does), else in a top-level folder named after the harness (`cline/`, `amp/`).
5. **Every metadata file is generated** from one config file by a no-dependency script with a
   `--check` mode that CI runs. Name, version, description, author, licence, keywords and URLs
   are written once.
6. **One icon**: `assets/icon.png`, square PNG, 512-2048 px, under 2 MB. It satisfies every
   harness that takes an icon (details below).

## The five format families

| Family | Harnesses | What they read |
|---|---|---|
| **A. Agent Plugins 1.0** (open standard) | OpenAI Codex, GitHub Copilot CLI, VS Code agent plugins, Cursor (skills + MCP only), Kiro, Qwen Code, Hermes, Devin, Antigravity (shadowed by its own file) | root `plugin.json` with `$schema`, `skills/<n>/SKILL.md`, root `mcp.json` |
| **B. Claude layout** | Claude Code natively; also read by Copilot CLI (legacy), VS Code, Factory Droid, Augment Auggie, JetBrains Junie (marketplace), Devin, `npx skills`, Qwen (converts) | `.claude-plugin/plugin.json` (+ `marketplace.json`), components at the root |
| **C. Own manifest file** | Cursor (full component set), Antigravity, Gemini CLI, Qwen Code (native), Kimi Code, Muse | `.cursor-plugin/plugin.json`, `.antigravity-plugin/plugin.json`, `gemini-extension.json`, `qwen-extension.json`, `.kimi-plugin/plugin.json`, `.muse-plugin/plugin.json` |
| **D. Code packages** | opencode, Pi, Cline, Amp, Hermes (native) | a TS/JS/Python package with its own entry point |
| **E. Skills only** | `npx skills` (skills.sh), opencode HTTP skill catalog | `skills/`, `skills/index.json` |

Families A and B together reach every harness in A-C at least for skills and MCP. C adds the
components only those harnesses can load (Cursor rules and hooks, Gemini commands and context,
Antigravity rules and subagents). D is code and is optional per plugin.

## Proposed tree

Legend: **core** = in every plugin made from the template; **gen** = generated, never edited by
hand; **opt** = add when the plugin uses that component; **doc** = described here and in the
README, not created in the template.

```
.
├── plugin.config.json            core  single source of truth for all metadata (see below)
├── plugin.json                   gen   Agent Plugins 1.0 manifest (family A) + extensions.com.openai
├── mcp.json                      gen   Agent Plugins MCP file ($schema, type, ${PLUGIN_ROOT})
├── skills/                       core  harness-neutral skills, one folder each
│   ├── <name>/SKILL.md                 Agent Skills spec; optional scripts/, references/, assets/
│   └── index.json                gen   opencode HTTP skill catalog
├── agents/                       opt   subagents, Claude-style Markdown (Claude, Cursor, Gemini,
│   └── <name>.md                       Augment, Devin, Qwen, Antigravity; Droid merges into droids/)
├── commands/                     opt   slash commands (Claude, Cursor, Augment, Qwen *.md;
│   ├── <name>.md                       prefer skills: most harnesses expose skills as /commands)
│   └── <name>.toml               opt   Gemini CLI commands (TOML); Claude and Cursor ignore .toml
├── hooks/                        opt
│   ├── hooks.json                opt   Claude schema; also read by Augment, Junie, Droid; Gemini
│   │                                   tolerates it (superpowers) [T: whether Gemini runs it]
│   ├── hooks-cursor.json         gen   Cursor schema (version 1, camelCase), named by .cursor-plugin
│   ├── run-hook.cmd              opt   polyglot launcher: one file runs as cmd.exe batch and bash
│   └── <hook-name>               opt   the hook programs every harness's config points at
├── rules/                        opt   Antigravity rules (rules/<n>.md, trigger frontmatter),
│   └── <name>.md                       Devin rules; Cursor rules via .cursor-plugin (.mdc allowed)
├── mcp/                          opt   MCP server code the configs launch
│   └── servers.json              opt   neutral MCP source the generator turns into every MCP file
├── assets/
│   └── icon.png                  core  the only icon (Agent Plugins 1.1 fixes this path)
├── .claude-plugin/
│   ├── plugin.json               gen   Claude Code manifest (family B)
│   └── marketplace.json          gen   one-plugin marketplace, source "./" (Claude, Copilot,
│                                       Droid, Augment, Junie, Codex legacy)
├── .mcp.json                     gen   Claude-format MCP (${CLAUDE_PLUGIN_ROOT}); Cursor, Droid,
│                                       Augment, Devin read it too
├── .cursor-plugin/
│   └── plugin.json               gen   Cursor manifest: rules, agents, commands, hooks, mcpServers
├── .antigravity-plugin/
│   └── plugin.json               gen   Antigravity manifest ($schema antigravity v1, displayName, logo)
├── mcp_config.json               gen   Antigravity MCP file
├── gemini-extension.json         gen   Gemini CLI manifest (mcpServers inline, contextFileName)
├── GEMINI.md                     opt   Gemini CLI context file
├── com.github.copilot/           gen   Copilot CLI + VS Code extras for the Agent Plugins form
│   ├── agents/<name>.agent.md          generated from agents/
│   ├── commands/                       generated from commands/*.md
│   ├── hooks/hooks.json          opt   Copilot hook schema (version 1, camelCase events)
│   └── lsp.json                  opt
├── package.json                  gen   shared by opencode ("main") and Pi ("pi" key, keyword
│                                       "pi-package"); "type": "module"; version from the config
├── index.js                      opt   opencode v2 directory-form entry: re-exports the plugin
├── .opencode/plugins/<name>.js   opt   opencode plugin, V1 + V2 in one file, no dependencies
├── .pi/extensions/<name>.ts      opt   Pi extension (skills come from "pi.skills": ["./skills"])
├── .hermes-plugin/               opt   Hermes native plugin: plugin.yaml + __init__.py
├── .kimi-plugin/plugin.json      gen   Kimi Code manifest (skills, sessionStart, skillInstructions)
├── .muse-plugin/                 gen   Muse manifest + marketplace.json (skills listed by path)
├── cline/                        opt   Cline plugin (package.json "cline" key)     doc
├── amp/                          opt   Amp plugin module (index.ts)               doc
├── scripts/
│   └── build.ts                  core  generator (Node ≥ 22.18, erasable TypeScript, no
│                                       dependencies): writes every "gen" file; --check for CI
├── .github/workflows/
│   ├── check.yml                 core  generator --check, validators, tests
│   ├── release.yml               core  GitHub Release from git-cliff notes on a vX.Y.Z tag
│   └── notify-marketplace.yml    opt   start rjstone/plugin-marketplace's update job
├── AGENTS.md                     core  see "Root AGENTS.md" conflict below
├── CLAUDE.md                     core  "@AGENTS.md" (+ Claude-only notes); Claude doesn't load it
├── README.md                     core  ≥ 40 words (Claude directory check); install table
├── CHANGELOG.md                  gen   git-cliff
├── cliff.toml                    core
└── LICENSE                       core  MIT
```

Not generated, on purpose:

- **`.codex-plugin/plugin.json`**: Codex prefers the root `plugin.json`, and its
  `extensions.com.openai` object replaces `.codex-plugin/plugin.json` entirely.
- **`.github/plugin/`, `.plugin/`, root `marketplace.json`**: Copilot reads them before
  `.claude-plugin/`; a root `marketplace.json` would take priority over Claude's for Copilot.
- **`.factory-plugin/`, `.augment-plugin/`, `.devin-plugin/`, `.junie-extension/`**: each harness
  reads `.claude-plugin/` (Droid copies it to `.factory-plugin/` itself).
- **`qwen-extension.json`**: Qwen loads the Agent Plugins package natively and converts Gemini
  and Claude ones. Add it only for Qwen-only features (channels, workflows).
- **`.cursor-plugin/marketplace.json`, `.agents/plugins/marketplace.json`**: multi-plugin and
  Codex-catalog files belong in `rjstone/plugin-marketplace`, which already generates them.
- **`skills.sh.json`**: `npx skills` finds `skills/` by itself.

## The single config: `plugin.config.json`

```json
{
  "name": "my-plugin",
  "displayName": "My Plugin",
  "version": "0.1.0",
  "description": "One sentence, under 1024 characters.",
  "shortDescription": "Under 30 characters",
  "author": { "name": "rjstone", "url": "https://github.com/rjstone" },
  "homepage": "https://github.com/rjstone/my-plugin",
  "repository": "https://github.com/rjstone/my-plugin",
  "license": "MIT",
  "keywords": ["example"],
  "icon": "assets/icon.png",
  "category": "Productivity",
  "harnesses": {
    "agentPlugins": true, "claude": true, "cursor": true, "antigravity": true,
    "gemini": true, "copilotExtras": true, "opencodeCatalog": true,
    "opencode": false, "pi": true, "kimi": true, "muse": false, "hermes": false
  },
  "codex": { "interface": { "developerName": "rjstone", "capabilities": [] } },
  "claude": { "userConfig": {} },
  "cursor": {}, "antigravity": {}, "gemini": { "contextFileName": "GEMINI.md" }
}
```

- `harnesses` turns each generated output on or off. Off means the generator deletes it and
  `--check` fails if a copy is left (the marketplace's Cursor rule).
- Per-harness blocks merge extra fields into that harness's manifest only.
- **Version lives here only.** Claude: "set `version` in one place"; the one-plugin
  `marketplace.json` entry gets no version.
- Generator: TypeScript, as in `plugin-marketplace` (decided 2026-11-27): Node ≥ 22.18 runs it
  directly, erasable syntax only (`erasableSyntaxOnly` in `tsconfig.json`), no dependencies, and
  `npm run typecheck` in CI. It also replaces a version-bump list like superpowers'
  `.version-bump.json`: every file carrying the version is generated.

## Name rule (the intersection)

1-64 characters, `^[a-z0-9]+(-[a-z0-9]+)*$`:

- lowercase letters, digits, single hyphens; no periods (Antigravity forbids them, Agent Plugins
  allows them);
- not `claude`, and not starting `claude-`, `anthropic-` or `cc-plugin-` (Claude rejects these);
- equals the repo folder name (Gemini and Qwen expect the directory name to match).

## Conflicts and how the layout resolves them

| # | Conflict | Resolution |
|---|---|---|
| 1 | Copilot and VS Code read a root `plugin.json` **without** `$schema` as Copilot's legacy format. | The root `plugin.json` is always strict Agent Plugins 1.0 (`$schema`, closed field set). Copilot then uses the Agent Plugins form and ignores `.claude-plugin/`, so Copilot extras go in `com.github.copilot/`. |
| 2 | **MCP: four file names, three variable spellings.** Claude `.mcp.json` (`${CLAUDE_PLUGIN_ROOT}`), Agent Plugins `mcp.json` (`$schema`, `type` per server, `${PLUGIN_ROOT}`), Antigravity `mcp_config.json` (`${PLUGIN_ROOT}`), Gemini inline in `gemini-extension.json` (`${extensionPath}`). Cursor reads `mcp.json` but expands only `${CURSOR_PLUGIN_ROOT}` / `${CLAUDE_PLUGIN_ROOT}`. | One neutral `mcp/servers.json`; the generator writes each file with the right variable. `.cursor-plugin/plugin.json` sets `"mcpServers": "./.mcp.json"` so Cursor gets the `${CLAUDE_PLUGIN_ROOT}` form. |
| 3 | **`hooks/hooks.json` has several schemas**: Claude (PascalCase events, `{matcher, hooks:[{type,command}]}`; also Augment, Junie, Droid), Cursor (camelCase events, `{command, matcher}`), Gemini (fixed path, not redirectable; schema [U]). | `hooks/hooks.json` uses Claude's schema. Cursor's hooks are generated elsewhere and pointed to from `.cursor-plugin/plugin.json` (`hooks` is redirectable there). **[T]** Whether Gemini accepts a Claude-schema file, or one file can carry both event sets; else Gemini hooks are unsupported. |
| 4 | **Root `hooks.json` is claimed by four schemas**: Agent Plugins 1.1 draft, Antigravity, Devin, Copilot legacy. | No root `hooks.json` in the template. Antigravity and Devin hooks are documented as unsupported until 1.1 is final and the schemas are compared. |
| 5 | **Root `AGENTS.md`**: Devin loads it as an always-on rule for the plugin; Antigravity warns and ignores it; every coding agent working on the repo reads it as dev instructions. | **Decided (2026-11-27)**: keep dev instructions in `AGENTS.md` and accept that Devin users get them as a rule (superpowers does the same). |
| 6 | **Agents**: frontmatter differs (Claude `model: sonnet`, Antigravity `model: flash`, Copilot `*.agent.md`). | `agents/*.md` in Claude format is the source. The generator writes `com.github.copilot/agents/*.agent.md`. Antigravity reads `agents/` and ignores unknown model names **[T]**. |
| 7 | **Commands**: Claude and Cursor read `commands/*.md`, Gemini `commands/*.toml`, Qwen `commands/**/*.md` (and converts TOML), Antigravity warns about `commands/`. | Prefer skills (Claude, Codex, Antigravity, Devin, Cursor all show skills as slash commands). `commands/` is optional; `.md` and `.toml` coexist without clashing. |
| 8 | **Icon fields**: Claude `icon` (any path), Agent Plugins 1.1 fixed `assets/icon.png`, Codex `interface.logo` and `composerIcon` (both required), Cursor and Antigravity `logo` (Antigravity ≥ 128 px), Devin `logo`. | One `assets/icon.png`, referenced by every one of those fields. |
| 9 | **Cursor**: precedence between a root `plugin.json` and `.cursor-plugin/plugin.json` isn't documented. | **[T]** If Cursor picks the root one, it loses rules, agents and hooks; then document skills + MCP only. |
| 10 | **Claude `skills` manifest path adds to `skills/`** (doesn't replace), **Cursor's replaces** discovery. | Keep the default `skills/` everywhere; never set `skills` in a manifest. |
| 11 | **Root `CLAUDE.md`** isn't loaded by Claude for a plugin; `claude plugin validate` warns. | Accept the warning (it's the dev-instruction file), as in `github-ninja-plugin`. |
| 12 | **Codex discovers `hooks/hooks.json` by default** and would load the Claude-schema file. | Set `hooks: {}` in the OpenAI settings (`extensions.com.openai.hooks` in the root `plugin.json`, or `.codex-plugin/plugin.json`), as superpowers does, unless the plugin ships Codex hooks. |
| 13 | **Codex: root `plugin.json` vs `.codex-plugin/plugin.json`.** Docs prefer the root Agent Plugins form; superpowers uses `.codex-plugin/` (with `skills`, `hooks: {}`, `interface`). | Root form, per the docs, with `extensions.com.openai`. **[T]** If it misbehaves, generate `.codex-plugin/plugin.json` instead (the generator can emit either). |

## Path and environment variables

| Harness | Plugin root | Persistent data | Where they expand |
|---|---|---|---|
| Agent Plugins (Codex, Copilot, Kiro [U], Qwen, Hermes, Devin, VS Code) | `${PLUGIN_ROOT}` | `${PLUGIN_DATA}` | MCP `args`, `env`, `cwd`; 1.1 hook `args`; also set as env vars |
| Claude Code | `${CLAUDE_PLUGIN_ROOT}` | `${CLAUDE_PLUGIN_DATA}` | MCP, LSP, hooks, skill/agent bodies; `${user_config.KEY}` |
| Cursor | `${CURSOR_PLUGIN_ROOT}`, `${CLAUDE_PLUGIN_ROOT}` | none | MCP `command`, `args`, `env`, `cwd`; `${VAR}` from `variables` |
| Antigravity | `${PLUGIN_ROOT}` | `${PLUGIN_DATA}` | MCP only (not `hooks.json`: hooks run with the plugin root as cwd) |
| Gemini CLI / Qwen native | `${extensionPath}` | none | manifest and `hooks/hooks.json`; `${workspacePath}`, `${/}` |
| Factory Droid | `DROID_PLUGIN_ROOT`, `CLAUDE_PLUGIN_ROOT` | `DROID_PLUGIN_DATA`, `CLAUDE_PLUGIN_DATA` | bodies, MCP `command`/`args`/`url` |
| Augment Auggie | `${AUGMENT_PLUGIN_ROOT}`, `${CLAUDE_PLUGIN_ROOT}` | none | hook commands |
| Junie | `${JUNIE_EXTENSION_ROOT}`, `${CLAUDE_PLUGIN_ROOT}` | none | hooks |
| Copilot CLI | `PLUGIN_ROOT` (+ `COPILOT_` and `CLAUDE_` aliases) | `PLUGIN_DATA` | stdio MCP only; remote MCP values are literal |

Hook and MCP programs should read the root from the environment, not hard-code it.

## Install matrix (what users run)

| Harness | Install from this repo |
|---|---|
| Claude Code | `/plugin marketplace add <owner>/<repo>`, `/plugin install <name>@<marketplace>` |
| Codex | `codex plugin marketplace add <owner>/<repo>` (reads `.claude-plugin/marketplace.json` as legacy) |
| Copilot CLI | `copilot plugin install <owner>/<repo>` |
| VS Code | `chat.plugins.marketplaces`: `"<owner>/<repo>#<ref>"` |
| Cursor | marketplace submission, or copy to `~/.cursor/plugins/local/<name>` |
| Antigravity | `agy plugin install https://github.com/<owner>/<repo>` |
| Gemini CLI | `gemini extensions install https://github.com/<owner>/<repo>`; gallery: topic `gemini-cli-extension` |
| Qwen Code | `qwen extensions install <owner>/<repo>` |
| Kiro | Powers panel > Add Custom Power > repo URL |
| Factory Droid | `droid plugin marketplace add <owner>/<repo>`, `droid plugin install <name>@<marketplace>` |
| Augment Auggie | `auggie plugin marketplace add <owner>/<repo>` |
| Junie CLI | `/extensions marketplace add <owner>/<repo>`, `/extensions install <name>` |
| Devin | `devin plugins install <owner>/<repo>` |
| Hermes | `hermes plugins install <owner>/<repo>` (Agent Plugins form, installs disabled) |
| opencode | code: `opencode plugin add github:<owner>/<repo>` (root `package.json` `main`); skills only: add `https://raw.githubusercontent.com/<owner>/<repo>/main/skills/` to `skills` |
| Pi | `pi install git:github.com/<owner>/<repo>@vX.Y.Z` (root `package.json` `pi` key) |
| Kimi Code | from its plugin marketplace or path (`.kimi-plugin/plugin.json`) [U: install command] |
| Muse | `.muse-plugin/marketplace.json` [U: install command] |
| Amp | `amp plugins add <url>` (code plugin in `amp/`) |
| Cline | `cline plugin install <git-url>` (code plugin in `cline/`) |
| `npx skills` | `npx skills add <owner>/<repo>` |

## Validation in CI (`check.yml`)

| Check | Command | Notes |
|---|---|---|
| Generated files fresh | `node scripts/build.ts --check` | fails on stale, missing or disabled-but-present files |
| Generator types | `npm run typecheck` | `tsc` strict, `erasableSyntaxOnly` |
| Claude | `claude plugin validate .` and `--profile directory` | both manifests |
| Antigravity | `agy plugin validate --strict .` | **[T]** whether the CLI installs on a CI runner |
| Hermes | `hermes plugins validate` | optional |
| Agent Plugins | JSON Schema check of `plugin.json` and `mcp.json` against the 1.0.0 schemas | vendored schema copies (clients must not fetch schemas at load) |
| Skills | `skills-ref validate skills/<name>` or a stdlib frontmatter check | name = folder, description ≤ 1024 |
| opencode code | `bun run typecheck`, `bun test`, `bun run build` in `opencode/` | only when `opencode/` exists |

No validator exists for Codex, Copilot, VS Code, Cursor, Gemini, Qwen, Kiro, Droid, Augment, Junie
or Devin: the schema checks and real installs (below) cover them.

## To test before calling the template done

Tracked in `TODO.md`.

## Checked against superpowers (obra/superpowers v7.0.2, 2026-11-03)

superpowers ships one skills library to Claude Code, Codex, Cursor, Antigravity, Devin, Kimi
Code, Muse, Hermes, Gemini CLI, opencode and Pi from one repo root. Its layout:

| File | What it shows |
|---|---|
| `.claude-plugin/plugin.json`, `marketplace.json` (`source: "./"`) | the Claude form; Copilot, VS Code, Droid, Augment and Junie get it from here |
| `.codex-plugin/plugin.json` | Codex legacy form: `skills: "./skills/"`, `hooks: {}`, `interface` with `composerIcon` (SVG) and `logo` (PNG) |
| `.agents/plugins/marketplace.json` | Codex catalog, `source: {source: "url", url: "./"}`, `policy`, `category` |
| `.cursor-plugin/plugin.json` | `skills`, `hooks: "./hooks/hooks-cursor.json"` |
| `.antigravity-plugin/plugin.json` | `displayName`, `logo`, `suggestedPrompts`; no hooks, MCP or agents |
| `.devin-plugin/plugin.json` | Devin's own manifest (it is read before `.claude-plugin/`) |
| `.kimi-plugin/plugin.json` | Kimi Code: `skills`, `sessionStart: {skill}`, `skillInstructions` (tool-name mapping), `interface` |
| `.muse-plugin/plugin.json`, `marketplace.json` | Muse: `schemaVersion: 1`, `capabilities.skills[]` listed by path, hooks as `{id, event, command[], timeoutMs}` |
| `.hermes-plugin/plugin.yaml`, `__init__.py` | Hermes native plugin in a dot folder (`provides_hooks: [pre_llm_call]`) |
| `gemini-extension.json` + `GEMINI.md` | name, description, version, `contextFileName` only |
| `package.json` + `index.js` + `.opencode/plugins/superpowers.js` | opencode via `main` and the directory form; one dependency-free JS file serves V1 and V2 |
| `package.json` `pi` key + `.pi/extensions/superpowers.ts` | Pi via `keywords: ["pi-package"]`, `pi.extensions`, `pi.skills: ["./skills"]` |
| `hooks/hooks.json`, `hooks-cursor.json`, `run-hook.cmd`, `session-start` | Claude hooks with `${CLAUDE_PLUGIN_ROOT}` and a `powershell` variant; Cursor hooks with a relative command |
| `.version-bump.json` | 12 files carry the version; a script bumps them all |
| root `AGENTS.md` | dev instructions, so Devin users get them as a rule (conflict 5) |

Not demonstrated there: a root Agent Plugins `plugin.json`, `mcp.json`, agents, commands,
`com.github.copilot/`, Kiro, Qwen-native or Cline.

## Harness reference (from the 2026-11-27 research)

### Agent Plugins 1.0 (agent-plugins.org; spec repo agentplugins/agent-plugins-spec)
- `plugin.json`: `$schema` (required, `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`),
  `name` (required, 1-64, `a-z0-9-.`), `version`, `description`, `author{name,email,url}`,
  `homepage`, `repository`, `license`, `keywords[]`, `extensions{<reverse-domain>:{}}`. Closed
  schema: unknown fields are reported and ignored. 1.1.0 draft adds `displayName`, root
  `hooks.json`, `assets/icon.png`.
- Fixed locations: `skills/<n>/SKILL.md` (no deeper nesting), root `mcp.json`
  (`$schema` + `mcpServers`; each server `type`: `stdio` | `streamable-http` | `sse`), client
  folders named by namespace.

### Claude Code (code.claude.com/docs/en/plugins/manifest-reference)
- `.claude-plugin/plugin.json`: only `name` required. Notable fields: `version`, `description`,
  `author`, `license`, `keywords`, `icon`, `homepage`, `repository`, `userConfig`, `engines`,
  `dependencies`, component overrides (`skills` adds; `commands`, `agents`, `outputStyles`,
  `workflows` replace; `hooks`, `mcpServers`, `lspServers` merge). Paths start with `./`.
- Defaults: `skills/`, `commands/*.md`, `agents/*.md`, `hooks/hooks.json`, `.mcp.json`,
  `.lsp.json`, `output-styles/`, `workflows/*.js`, `themes/`, `monitors/monitors.json`, `bin/`.
- Directory checks: README ≥ 40 words, licence, pinned `npx`/`uvx`, no binaries except images and
  fonts, files < 256 KiB, ≤ 512 files.

### OpenAI Codex (developers.openai.com/plugins/build/plugins)
- Root Agent Plugins `plugin.json` preferred; `.codex-plugin/plugin.json` is the fallback.
- `extensions.com.openai`: `interface{displayName ≤30, shortDescription ≤30, longDescription,
  developerName, category, capabilities[], websiteURL, supportURL, privacyPolicyURL,
  termsOfServiceURL, defaultPrompt, brandColor, composerIcon, logo}`, `apps` (`./.app.json`),
  `hooks`, `onboardingSkill`.
- Hooks: `hooks/hooks.json`, desktop plugins only, need user trust, not in the public directory.

### GitHub Copilot CLI (docs.github.com, cli-plugin-reference)
- Agent Plugins root `plugin.json` first; legacy lookup `.plugin/plugin.json`, `plugin.json`,
  `.github/plugin/plugin.json`, `.claude-plugin/plugin.json`.
- Agent Plugins extras under `com.github.copilot/`: `agents/*.agent.md`, `commands/`, `rules/`,
  `hooks/hooks.json` (`{"version":1,"hooks":{"preToolUse":[...]}}`), `lsp.json`.

### VS Code agent plugins (code.visualstudio.com, agent-plugin-reference)
- Detects Agent Plugins, Copilot, Claude and `.plugin/` formats. Adds `automations/*.automation.md`.
  Dev testing: `chat.pluginLocations`.

### Cursor (cursor.com/docs/reference/plugins)
- `.cursor-plugin/plugin.json`: `name` required; `logo`, `rules`, `agents`, `skills`,
  `commands` (replace discovery), `hooks`, `mcpServers`, `variables`. Defaults: `rules/`
  (`.md`, `.mdc`), `agents/`, `skills/`, `commands/`, `hooks/hooks.json` (camelCase events),
  `mcp.json`.

### Google Antigravity (antigravity.google/docs/plugins)
- `.antigravity-plugin/plugin.json` beats root `plugin.json`. `$schema`
  `https://antigravity.google/schemas/v1/plugin.json`; `name` (no periods), `displayName`,
  `description`, `version`, `logo`, `author` (marketplace requires these), `suggestedPrompts`,
  `skills` (adds dirs), `disabled`, `extensions`.
- `mcp_config.json`, `agents/<n>.md`, `rules/` (`AGENTS.md`/`GEMINI.md` always on, others with
  `trigger`), root `hooks.json`, `assets/`, `scripts/`. Ignored with warnings: `.mcp.json`,
  `mcp.json`, root `AGENTS.md`/`GEMINI.md`, `hooks/hooks.json`, `commands/`.

### Gemini CLI (geminicli.com/docs/extensions/reference)
- `gemini-extension.json`: `name`, `version` (required), `description`, `mcpServers`,
  `contextFileName` (default `GEMINI.md`), `excludeTools`, `migratedTo`, `settings[]`, `themes`.
- `commands/*.toml` (`commands/a/b.toml` → `/a:b`), `skills/`, `agents/*.md`, `hooks/hooks.json`,
  `policies/*.toml`. Replaced by Antigravity CLI for unpaid users on 2026-06-18.

### Qwen Code (qwenlm.github.io/qwen-code-docs)
- Loads Agent Plugins natively (skills + MCP only); converts Gemini extensions and Claude plugins;
  native `qwen-extension.json` adds `channels`, `workflows`, `commands`, `agents`.

### Kiro (kiro.dev/docs/powers)
- Root Agent Plugins `plugin.json` (docs require `version`, `description`, `author`, `keywords`
  too); legacy `POWER.md`. Only `skills/` and `mcp.json`.

### Factory Droid (docs.factory.com/harness/plugins)
- Reads `.claude-plugin/`; translates `agents/` → `droids/`, `.mcp.json` → `mcp.json`. Needs a
  marketplace wrapper (bare directories are rejected).

### Augment Auggie (docs.augmentcode.com/cli/plugins)
- `.augment-plugin/` or `.claude-plugin/`; Claude layout for commands, agents, skills, hooks,
  `.mcp.json`.

### JetBrains Junie CLI (junie.jetbrains.com/docs/junie-cli-extensions.html)
- Marketplace `.junie-extension/marketplace.json` or `.claude-plugin/marketplace.json`;
  per-extension `extension.json` (undocumented); Claude-layout hooks.

### Devin (docs.devin.ai/cli/extensibility/plugins/overview)
- Lookup: `.devin-plugin/plugin.json`, `.claude-plugin/plugin.json`, root `plugin.json`. Loads
  root `AGENTS.md` as an always-on rule, `rules/*.md`, `agents/`, root `hooks.json`, `.mcp.json`.

### Hermes Agent (hermes-agent.nousresearch.com)
- Native `plugin.yaml` + `__init__.py` `register(ctx)`; also loads Agent Plugins packages
  (skills + `mcp.json`), installed disabled. `hermes plugins validate`.

### opencode v2 (opencode.ai/docs/build/plugins)
- npm package; `package.json` `exports`: `.`/`./server`, `./tui`, `./gui-experimental`, `./rpc`.
  Everything registers in code in `setup(ctx)`. HTTP skill catalog: `index.json` =
  `{"skills":[{"name","version","files":[]}]}`.

### Pi (earendil-works/pi docs/packages.md)
- `package.json` with `keywords: ["pi-package"]` and optional `pi{extensions, skills, prompts,
  themes}`; without it, conventional `extensions/`, `skills/`, `prompts/`, `themes/`. Host
  packages go in `peerDependencies`.

### Cline (docs.cline.bot/customization/plugins)
- `package.json` `cline.plugins[{paths, capabilities}]`; entry exports an `AgentPlugin` with
  `setup(api, ctx)`. SDK/CLI only, not the IDE extensions.

### Amp (ampcode.com/docs/customize/plugins)
- `<name>/index.ts` exporting `default function (amp: PluginAPI)`; skills only via
  `amp.registerSkill({path})`.

### npx skills (vercel-labs/skills)
- Finds a root `SKILL.md`, then `skills/` (and `.curated`, `.experimental`, `.system`) up to 3
  levels, then ~50 agent skill folders; also reads `.claude-plugin/plugin.json` and
  `marketplace.json`. Frontmatter (Agent Skills spec): `name` (= folder, 1-64), `description`
  (1-1024), optional `license`, `compatibility`, `metadata`, `allowed-tools`.
