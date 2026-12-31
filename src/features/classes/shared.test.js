import { expect, test } from 'vitest';
import { nearestClass } from './shared';

test('a new class is like one of its level, else of the next lower, else of the next higher level', () => {
  const grades = [5, 9, 2, 7, 4].map((id) => ({ id })); // in the order of the school, whatever their numbers
  const like = (gradeId, ...levels) =>
    nearestClass(
      gradeId,
      levels.map((x, id) => ({ id, gradeId: x })),
      grades,
    )?.gradeId;
  expect(like(2, 5, 2, 7)).toBe(2);
  expect(like(2, 5, 9, 7)).toBe(9);
  expect(like(2, 5, 7)).toBe(5);
  expect(like(5, 4, 7)).toBe(7);
  expect(like(5)).toBeUndefined();
  expect(
    nearestClass(
      2,
      [
        { id: 1, gradeId: 2 },
        { id: 2, gradeId: 2 },
      ],
      grades,
    ).id,
  ).toBe(1);
});
