import { expect, test } from 'vitest';
import { clampPage, fold, pair, reach, step, turnOf } from './flip';

const page = { w: 100, h: 140, cy: 140 };
const go = (m, q) => ({ x: m[0] * q.x + m[2] * q.y + m[4], y: m[1] * q.x + m[3] * q.y + m[5] });

test('the corner lies where it is held, and the spine does not move', () => {
  const f = fold({ x: 20, y: 120 }, page);
  const corner = go(f.m, { x: 100, y: 140 });
  expect(corner.x).toBeCloseTo(20);
  expect(corner.y).toBeCloseTo(120);
  expect(f.keep).toContainEqual({ x: 0, y: 140 });
  expect(f.keep).not.toContainEqual({ x: 100, y: 140 });
});

test('turned completely, the page lies on the other side', () => {
  const f = fold({ x: -100, y: 140 }, page);
  expect(go(f.m, { x: 100, y: 0 }).x).toBeCloseTo(-100);
  expect(go(f.m, { x: 0, y: 70 })).toEqual({ x: expect.closeTo(0), y: expect.closeTo(70) });
});

test('paper does not tear: the corner follows only as far as it reaches', () => {
  const p = reach({ x: -400, y: -300 }, page);
  expect(Math.hypot(p.x, p.y - 140)).toBeLessThanOrEqual(100.001);
  expect(fold({ x: 100, y: 140 }, page)).toBe(null);
});

test('the cover lies alone, then two pages at a time', () => {
  expect([1, 2, 3, 4].map(pair)).toEqual([
    [0, 1],
    [2, 3],
    [2, 3],
    [4, 5],
  ]);
  expect([step(1, 1, 5, true), step(3, 1, 5, true), step(5, 1, 5, true), step(3, -1, 5, true), step(1, -1, 5, true)]).toEqual([2, 4, null, 1, null]);
  expect(step(6, 1, 6, true)).toBe(null); // an even number of pages: the last one lies on the left
  expect([step(1, -1, 5), step(5, 1, 5), step(2, 1, 5)]).toEqual([null, null, 3]);
  expect([clampPage('x', 5), clampPage(99, 5), clampPage(-2, 5)]).toEqual([1, 5, 1]);
});

test('a turned sheet has the next page on its back, also over many pages', () => {
  expect(turnOf(1, 2, true)).toMatchObject({ kind: 'right', front: 1, back: 2, still: [[0, 'left'], [3, 'right']] }); // prettier-ignore
  expect(turnOf(9, 2, true)).toMatchObject({ kind: 'left', front: 8, back: 3, still: [[2, 'left'], [9, 'right']] }); // prettier-ignore
  expect(turnOf(4, 3)).toMatchObject({ reverse: true, front: 3, still: [[4, 'right']] });
});
