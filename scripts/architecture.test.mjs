import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ALLOWED_INTERNAL,
  LLM_GATEWAY,
  findViolations,
  importSpecifiers,
  loadWorkspaces,
} from './check-architecture.mjs';

const ws = (name, files = [], dependencies = []) => ({
  name,
  dir: name,
  dependencies,
  files: files.map(([path, imports]) => ({ path, imports })),
});

test('importSpecifiers finds static, dynamic, side-effect, re-export and require imports', () => {
  const text = `
    import a from 'zod';
    import type { B } from "@vorchain/engine/types";
    import { c,
      d } from 'node:fs';
    export * from 'react';
    export { e } from '@vorchain/llm';
    import './local.css';
    import 'side-effect';
    const f = await import('next/navigation');
    const g = require('papaparse');
    import h from './relative';
    import i from '../up';
  `;
  assert.deepEqual(importSpecifiers(text).sort(), [
    '@vorchain/engine/types',
    '@vorchain/llm',
    'next/navigation',
    'node:fs',
    'papaparse',
    'react',
    'side-effect',
    'zod',
  ]);
});

test('importSpecifiers ignores words in comments and strings that merely contain "import"', () => {
  assert.deepEqual(importSpecifiers('const important = "from \'x\'"; // reimport(x)'), []);
});

test('a clean graph has no violations', () => {
  assert.deepEqual(
    findViolations([
      ws('@vorchain/engine', [['packages/engine/src/a.ts', ['zod']]]),
      ws(
        '@vorchain/parsers',
        [['packages/parsers/src/a.ts', ['@vorchain/engine']]],
        ['@vorchain/engine'],
      ),
    ]),
    [],
  );
});

test('the engine importing UI, network, AI, DOM framework or Node fails', () => {
  for (const bad of [
    '@vorchain/ui',
    '@vorchain/llm',
    '@vorchain/parsers',
    'react',
    'next/server',
    'node:fs',
    'fs',
    'axios',
    'openai',
    '@anthropic-ai/sdk',
  ]) {
    const result = findViolations([ws('@vorchain/engine', [['packages/engine/src/x.ts', [bad]]])]);
    assert.ok(result.length > 0, `${bad} should fail`);
    assert.match(result[0], /packages\/engine\/src\/x\.ts/);
  }
});

test('the engine may not list an internal package in package.json', () => {
  const result = findViolations([ws('@vorchain/engine', [], ['@vorchain/ui'])]);
  assert.match(result[0], /package\.json depends on @vorchain\/ui/);
});

test('only the gateway in the web app may import @vorchain/llm', () => {
  assert.deepEqual(findViolations([ws('@vorchain/web', [[LLM_GATEWAY, ['@vorchain/llm']]])]), []);
  const result = findViolations([
    ws('@vorchain/web', [['apps/web/src/components/demo/panel.tsx', ['@vorchain/llm']]]),
  ]);
  assert.match(result[0], /only apps\/web\/src\/ai\/gateway\.ts may/);
});

test('UI and llm stay free of other internal packages; agent and mcp keep their lanes', () => {
  assert.ok(
    findViolations([ws('@vorchain/ui', [['packages/ui/src/a.ts', ['@vorchain/engine']]])]).length >
      0,
  );
  assert.ok(
    findViolations([ws('@vorchain/llm', [['packages/llm/src/a.ts', ['@vorchain/engine']]])])
      .length > 0,
  );
  assert.ok(
    findViolations([ws('@vorchain/agent', [['packages/agent/src/a.ts', ['@vorchain/engine']]])])
      .length > 0,
  );
  assert.ok(
    findViolations([ws('@vorchain/mcp', [['packages/mcp/src/a.ts', ['@vorchain/llm']]])]).length >
      0,
  );
  assert.ok(
    findViolations([ws('@vorchain/parsers', [['packages/parsers/src/a.ts', ['@vorchain/ui']]])])
      .length > 0,
  );
});

test('a workspace missing from the allow-list fails, so new packages need a decision', () => {
  assert.match(findViolations([ws('@vorchain/new-thing')])[0], /not in ALLOWED_INTERNAL/);
});

test('the real repository passes and the scan really sees the sources', () => {
  const workspaces = loadWorkspaces();
  assert.deepEqual(findViolations(workspaces), []);
  const names = workspaces.map((w) => w.name).sort();
  assert.deepEqual(names, Object.keys(ALLOWED_INTERNAL).sort());
  const engine = workspaces.find((w) => w.name === '@vorchain/engine');
  assert.ok(engine.files.length > 10, 'engine sources were found');
  assert.ok(
    engine.files.every((f) => !/\.test\./.test(f.path)),
    'tests are skipped',
  );
  const web = workspaces.find((w) => w.name === '@vorchain/web');
  const gateway = web.files.find((f) => f.path === LLM_GATEWAY);
  assert.ok(gateway?.imports.includes('@vorchain/llm'), 'the gateway import is seen');
});
