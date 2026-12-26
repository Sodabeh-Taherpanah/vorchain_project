import assert from 'node:assert/strict';
import { test } from 'node:test';

import { exitCode, findPlaceholders } from './check-todo-owner.mjs';

test('findPlaceholders returns each marker with its JSON path, including inside arrays', () => {
  const catalog = {
    a: 'Fine text',
    privacy: { sections: [{ paragraphs: ['Mail: TODO(owner: E-Mail) und TODO(owner: Telefon)'] }] },
  };
  assert.deepEqual(findPlaceholders(catalog), [
    { path: 'privacy.sections.0.paragraphs.0', marker: 'TODO(owner: E-Mail)' },
    { path: 'privacy.sections.0.paragraphs.0', marker: 'TODO(owner: Telefon)' },
  ]);
});

test('findPlaceholders ignores plain TODOs, non-strings and null', () => {
  assert.deepEqual(findPlaceholders({ a: 'TODO later', b: 3, c: null, d: [true] }), []);
});

test('exitCode warns by default and fails only in strict mode with open placeholders', () => {
  assert.equal(exitCode(5, false), 0);
  assert.equal(exitCode(5, true), 1);
  assert.equal(exitCode(0, true), 0);
});
