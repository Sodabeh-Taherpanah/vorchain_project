// Architecture fitness check (backlog V-17). Fails when the package dependency graph or a
// package's imports break the rules of AGENTS.md section 4 and ADR-0002/0003/0018.
//
//   node scripts/check-architecture.mjs
//
// ESLint (`vorchain/boundaries`) already checks imports per file. This check is independent of
// ESLint and also reads each package.json, so a forbidden dependency cannot slip in through a
// config change, a disabled rule or a new `package.json` entry. Pure functions are exported for
// the unit tests (`architecture.test.mjs`).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Internal packages each workspace may depend on. `@vorchain/config` is dev tooling, always allowed. */
export const ALLOWED_INTERNAL = {
  '@vorchain/engine': [],
  '@vorchain/ui': [],
  '@vorchain/llm': [],
  '@vorchain/parsers': ['@vorchain/engine'],
  '@vorchain/sample-data': ['@vorchain/engine', '@vorchain/parsers'],
  '@vorchain/agent': ['@vorchain/llm'],
  '@vorchain/mcp': ['@vorchain/engine', '@vorchain/parsers', '@vorchain/sample-data'],
  '@vorchain/web': [
    '@vorchain/engine',
    '@vorchain/parsers',
    '@vorchain/sample-data',
    '@vorchain/ui',
    '@vorchain/llm',
  ],
  '@vorchain/config': [],
};

/** The engine is a pure domain core: no UI, DOM, network, AI, Node or I/O (AGENTS.md section 2). */
const ENGINE_FORBIDDEN = [
  /^react(\/|$)/,
  /^react-dom(\/|$)/,
  /^next(\/|$)/,
  /^node:/,
  /^(fs|path|os|http|https|net|child_process|worker_threads)(\/|$)/,
  /^@vorchain\//,
  /^(axios|undici|node-fetch|ws)$/,
  /^(openai|@anthropic-ai\/.*|ollama)$/,
];

/** Files in `apps/web/src` that may import `@vorchain/llm` (ADR-0018: one lazy gateway). */
export const LLM_GATEWAY = 'apps/web/src/ai/gateway.ts';

const TEST_FILE = /\.(test|spec|bench)\.[cm]?[tj]sx?$|(^|\/)(__fixtures__|test|e2e)\//;
const SOURCE_FILE = /\.[cm]?[tj]sx?$/;
const IMPORT_SPECIFIER =
  /(?:^|[\s;{}])(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|(?:^|[^\w.$])import\s*\(\s*['"]([^'"]+)['"]\s*\)|(?:^|\s)import\s*['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)/g;

/** Bare (non-relative) module specifiers imported by a source text. */
export function importSpecifiers(text) {
  const found = new Set();
  for (const match of text.matchAll(IMPORT_SPECIFIER)) {
    const specifier = match[1] ?? match[2] ?? match[3] ?? match[4];
    if (specifier !== undefined && !specifier.startsWith('.') && !specifier.startsWith('/')) {
      found.add(specifier);
    }
  }
  return [...found];
}

/** `@vorchain/engine/foo` -> `@vorchain/engine`. */
const internalName = (specifier) => specifier.split('/').slice(0, 2).join('/');

/**
 * @param {{name: string, dir: string, dependencies: string[], files: {path: string, imports: string[]}[]}[]} workspaces
 * @returns {string[]} one message per violation
 */
export function findViolations(workspaces) {
  const violations = [];
  for (const workspace of workspaces) {
    const allowed = ALLOWED_INTERNAL[workspace.name];
    if (allowed === undefined) {
      violations.push(
        `${workspace.name}: not in ALLOWED_INTERNAL; add it with its allowed dependencies`,
      );
      continue;
    }
    const permitted = new Set([...allowed, '@vorchain/config', workspace.name]);
    for (const dep of workspace.dependencies) {
      if (dep.startsWith('@vorchain/') && !permitted.has(dep)) {
        violations.push(`${workspace.name}: package.json depends on ${dep}, which is not allowed`);
      }
    }
    for (const file of workspace.files) {
      for (const specifier of file.imports) {
        if (specifier.startsWith('@vorchain/') && !permitted.has(internalName(specifier))) {
          violations.push(
            `${file.path}: imports ${specifier}, which ${workspace.name} must not use`,
          );
        }
        if (
          workspace.name === '@vorchain/web' &&
          internalName(specifier) === '@vorchain/llm' &&
          file.path !== LLM_GATEWAY
        ) {
          violations.push(`${file.path}: imports ${specifier}; only ${LLM_GATEWAY} may (ADR-0018)`);
        }
        if (
          workspace.name === '@vorchain/engine' &&
          ENGINE_FORBIDDEN.some((re) => re.test(specifier))
        ) {
          violations.push(`${file.path}: the engine must stay pure but imports ${specifier}`);
        }
      }
    }
  }
  return violations;
}

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry.startsWith('.')) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}

function readWorkspace(dir) {
  const manifest = JSON.parse(readFileSync(join(ROOT, dir, 'package.json'), 'utf8'));
  const dependencies = Object.keys({
    ...manifest.dependencies,
    ...manifest.devDependencies,
    ...manifest.peerDependencies,
    ...manifest.optionalDependencies,
  });
  const files = [];
  const srcDir = join(ROOT, dir, 'src');
  try {
    for (const path of walk(srcDir)) {
      const rel = relative(ROOT, path).split('\\').join('/');
      if (!SOURCE_FILE.test(path) || TEST_FILE.test(rel) || rel.endsWith('.d.ts')) continue;
      files.push({ path: rel, imports: importSpecifiers(readFileSync(path, 'utf8')) });
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return { name: manifest.name, dir, dependencies, files };
}

export function loadWorkspaces() {
  const dirs = ['apps/web'];
  for (const entry of readdirSync(join(ROOT, 'packages'))) dirs.push(`packages/${entry}`);
  return dirs.map(readWorkspace);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const workspaces = loadWorkspaces();
  const violations = findViolations(workspaces);
  const fileCount = workspaces.reduce((sum, w) => sum + w.files.length, 0);
  if (violations.length > 0) {
    console.error(`Architecture check failed (${violations.length}):`);
    for (const violation of violations) console.error(`  - ${violation}`);
    process.exit(1);
  }
  console.log(
    `Architecture check passed: ${workspaces.length} workspaces, ${fileCount} source files.`,
  );
}
