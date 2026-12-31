import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { NAV } from '../app/nav';
import { I, Line } from './icons';

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : join(dir, f.name)));

// A missing one would take the whole screen down.
test('every icon that a screen uses exists', () => {
  const missing = files('src')
    .filter((f) => f.endsWith('.jsx') && !f.includes('.test.'))
    .flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\bI\.([a-zA-Z]+)\b/g)].filter(([, name]) => !I[name]).map(([, name]) => `${f}: ${name}`));
  expect(missing).toEqual([]);
  expect(NAV.filter((n) => !I[n.icon] || !Line[n.icon])).toEqual([]);
});
