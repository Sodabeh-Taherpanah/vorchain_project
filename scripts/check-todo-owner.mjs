// Lists the owner placeholders (`TODO(owner: …)`) that are still open (backlog P1-24).
//
//   node scripts/check-todo-owner.mjs            warn: print them, always exit 0
//   node scripts/check-todo-owner.mjs --strict   fail with exit 1 while any remain (P1-28 gate)
//
// Only the message catalogs are scanned: that is where the legal pages keep owner-specific text.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MESSAGES = ['apps/web/messages/de.json', 'apps/web/messages/en.json'];
const PLACEHOLDER = /TODO\(owner:[^)]*\)/gu;

/** @returns {{ path: string, marker: string }[]} every placeholder with the JSON path it sits at. */
export function findPlaceholders(value, path = '') {
  if (typeof value === 'string') {
    return [...value.matchAll(PLACEHOLDER)].map((match) => ({ path, marker: match[0] }));
  }
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) =>
    findPlaceholders(child, path === '' ? key : `${path}.${key}`),
  );
}

/** Exit code for the findings: only `--strict` turns open placeholders into a failure. */
export function exitCode(found, strict) {
  return strict && found > 0 ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const strict = process.argv.includes('--strict');
  let total = 0;
  for (const file of MESSAGES) {
    const found = findPlaceholders(
      JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')),
    );
    total += found.length;
    for (const { path, marker } of found) console.log(`${file}  ${path}  ${marker}`);
  }
  console.log(`${total} open TODO(owner) placeholder(s)${strict ? '' : ' (warning only)'}`);
  process.exitCode = exitCode(total, strict);
}
