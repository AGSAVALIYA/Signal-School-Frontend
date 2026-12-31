import { expect, test } from 'vitest';
import { monthOf } from './topics';

const row = (subjectName, sectionName, monthDone, monthTotal) => ({ subjectName, sectionName, monthDone, monthTotal });

test('the same subject of several classes is one line, and what is done comes last', () => {
  const { lines, done, total } = monthOf([
    row('Hindi', 'Std 3', 2, 2),
    row('Maths', 'Std 3', 1, 4),
    row('Drawing', 'Std 3', 0, 0),
    row('maths', 'Std 4', 0, 4),
  ]);
  expect(lines.map((x) => [x.name, x.classes, x.done, x.total])).toEqual([
    ['Maths', ['Std 3', 'Std 4'], 1, 8],
    ['Hindi', ['Std 3'], 2, 2],
  ]);
  expect([done, total]).toEqual([3, 10]);
  expect(monthOf([row('Drawing', 'Std 3', 0, 0)])).toEqual({ lines: [], done: 0, total: 0 });
});
