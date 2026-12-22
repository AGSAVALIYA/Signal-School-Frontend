import { expect, it } from 'vitest';
import { contentKey, newKey } from './once';

const VALID = /^[\w-]{8,80}$/; // what the server accepts

it('gives the same content the same key, and other content another one', () => {
  const rows = Array.from({ length: 200 }, (_, i) => ({ name: `प्रियंका ${i}`, classSectionId: 7 }));
  expect(contentKey(rows)).toBe(contentKey(structuredClone(rows)));
  const keys = new Set(Array.from({ length: 5000 }, (_, i) => contentKey([{ name: `Child ${i}`, classSectionId: 7 }])));
  expect(keys.size).toBe(5000);
  [contentKey([]), contentKey(rows), newKey()].forEach((k) => expect(k).toMatch(VALID));
  expect(newKey()).not.toBe(newKey());
});
