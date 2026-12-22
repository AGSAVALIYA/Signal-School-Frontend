import { expect, test } from 'vitest';
import { groupDays } from './groupDays';

const day = (id, date, name = 'Diwali', type = 'holiday') => ({ id, date, name, type });

test('a vacation over a month end is one entry', () => {
  const [g, ...rest] = groupDays([day(1, '2026-10-30'), day(2, '2026-10-31'), day(3, '2026-11-01')]);
  expect(rest).toEqual([]);
  expect(g).toEqual({ ids: [1, 2, 3], from: '2026-10-30', to: '2026-11-01', name: 'Diwali', type: 'holiday' });
});

test('a gap, another name or another type starts a new entry', () => {
  const groups = groupDays([
    day(1, '2026-10-01'),
    day(2, '2026-10-03'),
    day(3, '2026-10-04', 'Gandhi Jayanti'),
    day(4, '2026-10-05', 'Gandhi Jayanti', 'event'),
  ]);
  expect(groups.map((g) => g.ids)).toEqual([[1], [2], [3], [4]]);
});
