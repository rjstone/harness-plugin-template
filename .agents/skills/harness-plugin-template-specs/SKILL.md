---
name: harness-plugin-template-specs
description: Use when checking or changing rjstone/harness-plugin-template (or a plugin made from it) so that its generated manifests, folders and config files match what each coding harness documents - Claude Code, Codex, Copilot CLI, VS Code, Cursor, Antigravity, Gemini CLI, Qwen Code, Kiro, Factory Droid, Augment, Junie, Devin, Hermes, Kimi Code, Muse, opencode, Pi, Cline, Amp, Agent Plugins, Agent Skills and npx skills.
metadata:
  version: "0.1.0"
---

# Harness plugin template specs

One reference file per harness, holding only what the template needs to be correct: where the
manifest lives and in what lookup order, its JSON fields and limits, default component folders
(and whether a manifest path adds to or replaces them), MCP/hooks file names and path variables,
and name and icon rules. No plugin APIs or runtime behaviour.

These are summaries checked on the date at the top of each file. Before changing the generator
because of one, open the "Full docs" link in that file and confirm against the live page.
Claims marked **[U]** were not confirmed in a primary source; **[T]** needs a real install test.

## How to use

1. Find the harness below; read its reference file.
2. Compare with what the template generates on `main` (`node scripts/build.ts` output, listed in
   the "Template files" column) and with the "Harness reference" section of `main`'s AGENTS.md.
3. Where they differ, re-check the linked primary docs, then fix `scripts/generate.ts` (and
   AGENTS.md) on `main`, not the generated file. Every MCP file (`mcp.json`, `.mcp.json`,
   `mcp_config.json`, Gemini's inline `mcpServers`) is generated from `mcp/servers.json`.
4. When a doc has moved or changed, update the reference file and its "checked" date here.

## Harnesses

| Harness | Reference | Primary docs | Template files |
|---|---|---|---|
| Agent Plugins standard | [agent-plugins.md](references/agent-plugins.md) | [spec](https://agent-plugins.org/specification), [repo](https://github.com/agentplugins/agent-plugins-spec) | `plugin.json`, `mcp.json` |
| Agent Skills + `npx skills` | [agent-skills.md](references/agent-skills.md) | [spec](https://agentskills.io/specification), [vercel-labs/skills](https://github.com/vercel-labs/skills) | `skills/<name>/SKILL.md`, `skills.sh.json` |
| Claude Code | [claude-code.md](references/claude-code.md) | [manifest](https://code.claude.com/docs/en/plugins/manifest-reference), [marketplace](https://code.claude.com/docs/en/plugins/marketplace-reference) | `.claude-plugin/*`, `.mcp.json`, `hooks/hooks.json` |
| OpenAI Codex | [codex.md](references/codex.md) | [build plugins](https://developers.openai.com/plugins/build/plugins) | `plugin.json` `extensions["com.openai"]` |
| GitHub Copilot CLI | [copilot-cli.md](references/copilot-cli.md) | [CLI plugin reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference) | `plugin.json`, `com.github.copilot/` |
| VS Code agent plugins | [vscode.md](references/vscode.md) | [agent plugin reference](https://code.visualstudio.com/docs/agents/reference/agent-plugin-reference) | `plugin.json`, `com.github.copilot/` |
| Cursor | [cursor.md](references/cursor.md) | [plugins reference](https://cursor.com/docs/reference/plugins) (redirects to docs.grok.com), [plugin-template](https://github.com/cursor/plugin-template) | `.cursor-plugin/plugin.json` (its `hooks` field points at `hooks/hooks-cursor.json`, `mcpServers` at `.mcp.json`) |
| Google Antigravity | [antigravity.md](references/antigravity.md) | [plugins](https://antigravity.google/docs/plugins) | `.antigravity-plugin/plugin.json`, `mcp_config.json` |
| Gemini CLI | [gemini-cli.md](references/gemini-cli.md) | [extensions reference](https://geminicli.com/docs/extensions/reference) | `gemini-extension.json`, `GEMINI.md`, `commands/*.toml` |
| Qwen Code | [qwen-code.md](references/qwen-code.md) | [extensions](https://qwenlm.github.io/qwen-code-docs/en/users/extension/introduction) | `plugin.json` (Agent Plugins form) |
| Kiro | [kiro.md](references/kiro.md) | [create a power](https://kiro.dev/docs/powers/create/) | `plugin.json`, `mcp.json` |
| Factory Droid | [factory-droid.md](references/factory-droid.md) | [plugins](https://docs.factory.com/harness/plugins) | `.claude-plugin/*` |
| Augment Auggie | [augment.md](references/augment.md) | [plugins](https://docs.augmentcode.com/cli/plugins) | `.claude-plugin/*` |
| JetBrains Junie | [junie.md](references/junie.md) | [extensions](https://junie.jetbrains.com/docs/junie-cli-extensions.html) | `.claude-plugin/marketplace.json` |
| Devin | [devin.md](references/devin.md) | [plugins overview](https://docs.devin.ai/cli/extensibility/plugins/overview) | `.claude-plugin/plugin.json`, `AGENTS.md`, `rules/` |
| Hermes Agent | [hermes.md](references/hermes.md) | [plugins](https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins) | `plugin.json`, `mcp.json` |
| Kimi Code | [kimi-code.md](references/kimi-code.md) | [plugins](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/plugins) | `.kimi-plugin/plugin.json` |
| Muse | [muse.md](references/muse.md) | [plugins](https://meta-models.github.io/muse-code-sdk/next/guides/plugins/), [manifest](https://meta-models.github.io/muse-code-sdk/next/guides/plugins/reference/manifest/) | `.muse-plugin/*` |
| opencode | [opencode.md](references/opencode.md) | [build plugins](https://opencode.ai/docs/build/plugins/), [skills](https://opencode.ai/docs/skills/) | `package.json`, `skills/index.json` |
| Pi | [pi.md](references/pi.md) | [packages.md](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/packages.md) | `package.json` `pi` key |
| Cline | [cline.md](references/cline.md) | [plugins](https://docs.cline.bot/customization/plugins) | `package.json` `cline` key (not generated) |
| Amp | [amp.md](references/amp.md) | [plugins](https://ampcode.com/docs/customize/plugins) | `amp/` (not generated) |

## Fetching the docs

Several of these hosts are not reachable from a sandboxed session (cursor.com, kiro.dev,
docs.devin.ai, www.kimi.com, developers.openai.com, docs.github.com and others were blocked on
2026-12-01). A scraping tool that fetches from outside the sandbox (Firecrawl) reached all of
them, and so did Crawl4AI (`scrape`, `search`; its free plan allows about 10 requests a minute).
Where docs are silent, the harness's own source on GitHub or its official example plugins are
the next best source; say so in the reference file. Note when a page was read through a
summarising tool rather than verbatim.

## Common mistakes

- Copying a fact from `main`'s AGENTS.md into a reference file without checking the primary doc:
  AGENTS.md is what is being checked.
- Treating one harness's limit as universal (the 30-character `displayName` limit is Codex's).
- Adding a field to a manifest because another harness has it: a closed schema (Agent Plugins
  1.0.0) or an unknown-key warning (Claude's `icon`) makes the file worse.
