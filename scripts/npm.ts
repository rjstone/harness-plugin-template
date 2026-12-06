// The npm callers of the plugin's `npm` config block: npm-publish.yml (one matrix item per
// package) and mcp-registry.yml (one item per package with a `registry`). They call the reusable
// workflows in ci.repo; see AGENTS.md. These files are never in FIXED_OUTPUTS: removing `npm`
// leaves them on disk (a plugin that stops publishing deletes them by hand).

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serverJsonOf } from './types.ts';
import type { Config, NpmPackage } from './types.ts';

export const NPM_CALLER_PATHS = {
  publish: '.github/workflows/npm-publish.yml',
  registry: '.github/workflows/mcp-registry.yml',
} as const;

// Backticks are written @@TICK@@ and "$" before "{{" @@EXPR@@ (String.raw templates), as in generate.ts.
const NPM_PUBLISH_CALLER = String.raw`# Publishes this plugin's npm packages, staged for the maintainer's 2FA approval. Started by
# release.yml on a vX.Y.Z tag, or by hand (Run workflow on the tag).
# Generated from plugin.config.json by scripts/build.ts; don't edit by hand. The steps live in the
# CI repo named by @@TICK@@ci.repo@@TICK@@ (reusable workflow, called at @@TICK@@ci.ref@@TICK@@); see AGENTS.md.
name: npm-publish
on: workflow_dispatch
permissions: {}
jobs:
  publish:
    strategy:
      fail-fast: false
      matrix:
        include:
@@ITEMS@@    permissions:
      contents: read
      id-token: write   # npm trusted publishing (OIDC)
    uses: @@USES@@
    with:
      package-dir: @@EXPR@@{{ matrix.package-dir }}
      check-script: @@EXPR@@{{ matrix.check-script }}
      use-token: @@EXPR@@{{ vars.USE_TOKEN == '1' }}
`;

const MCP_REGISTRY_CALLER = String.raw`# Keeps the MCP Registry listing in step with npm: lists each newly published version (every few
# hours, or by hand with Run workflow).
# Generated from plugin.config.json by scripts/build.ts; don't edit by hand. The steps live in the
# CI repo named by @@TICK@@ci.repo@@TICK@@ (reusable workflow, called at @@TICK@@ci.ref@@TICK@@); see AGENTS.md.
name: mcp-registry
on:
  schedule:
    - cron: "17 */6 * * *"
  workflow_dispatch:
permissions: {}
jobs:
  registry:
    strategy:
      fail-fast: false
      matrix:
        include:
@@ITEMS@@    permissions:
      contents: read
      id-token: write   # the registry's GitHub OIDC login
    uses: @@USES@@
    with:
      mcp-name: @@EXPR@@{{ matrix.mcp-name }}
      npm-package: @@EXPR@@{{ matrix.npm-package }}
      package-dir: @@EXPR@@{{ matrix.package-dir }}
      server-json: @@EXPR@@{{ matrix.server-json }}
`;

// A YAML scalar: plain when that is safe, else JSON-quoted (valid YAML).
const scalar = (s: string) => (/^[A-Za-z0-9_./-][A-Za-z0-9_./:-]*$/.test(s) ? s : JSON.stringify(s));

// The package.json "name" of one npm entry; pushes an error and returns undefined without one.
export function npmPackageName(root: string, p: NpmPackage, errors: string[]): string | undefined {
  const file = join(root, p.dir, 'package.json');
  let name: unknown;
  try {
    if (existsSync(file)) name = (JSON.parse(readFileSync(file, 'utf8')) as { name?: unknown }).name;
  } catch { /* unreadable JSON counts as no name */ }
  if (typeof name !== 'string' || name === '') {
    errors.push(`npm: ${p.dir}/package.json is missing or has no name`);
    return undefined;
  }
  return name;
}

// Path -> text of the npm callers; empty when `npm` is not configured.
export function npmCallers(root: string, c: Config, errors: string[]): Map<string, string> {
  const out = new Map<string, string>();
  if (!c.npm) return out;
  const uses = (n: string) => `${c.ci.repo}/.github/workflows/plugin-${n}.yml@${c.ci.ref}`;
  const fill = (t: string, n: string, items: string) => t.replaceAll('@@TICK@@', '`').replaceAll('@@EXPR@@', '$')
    .replace('@@ITEMS@@', () => items).replace('@@USES@@', () => uses(n));
  const names = new Map<string, number>();
  const publish: string[] = [];
  const registry: string[] = [];
  c.npm.forEach((p, i) => {
    const name = npmPackageName(root, p, errors);
    if (name !== undefined) {
      const first = names.get(name);
      if (first !== undefined) errors.push(`npm: package name "${name}" is used by npm[${first}] and npm[${i}]`);
      else names.set(name, i);
    }
    publish.push(`          - package-dir: ${scalar(p.dir)}\n${p.checkScript ? `            check-script: ${scalar(p.checkScript)}\n` : ''}`);
    if (p.registry && name !== undefined) {
      registry.push(`          - mcp-name: ${scalar(p.registry)}\n            npm-package: ${scalar(name)}\n`
        + `            package-dir: ${scalar(p.dir)}\n            server-json: ${scalar(serverJsonOf(p))}\n`);
    }
  });
  out.set(NPM_CALLER_PATHS.publish, fill(NPM_PUBLISH_CALLER, 'npm-publish', publish.join('')));
  if (registry.length) out.set(NPM_CALLER_PATHS.registry, fill(MCP_REGISTRY_CALLER, 'mcp-registry', registry.join('')));
  return out;
}
