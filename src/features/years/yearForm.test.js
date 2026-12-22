import { expect, test } from 'vitest';
import { suggestNext, yearProblems } from './yearForm';

const y = { id: 1, name: '2025-26', startDate: '2025-06-01', endDate: '2026-04-30' };

test('the next year follows the pattern of the present one', () => {
  const next = (name) => suggestNext({ ...y, name }, '2026-05-10');
  expect(next('2025-26')).toEqual({ name: '2026-27', startDate: '2026-06-01', endDate: '2027-04-30' });
  expect(next('2099-00').name).toBe('2100-01');
  expect(next('2098-99').name).toBe('2099-00');
  expect(next('2025-2026').name).toBe('2026-2027');
  expect(next('First year').name).toBe('First year +1');
});

test('after a long break the present year is suggested, not one that is over', () => {
  expect(suggestNext(y, '2027-04-30').name).toBe('2026-27');
  expect(suggestNext(y, '2028-07-01')).toEqual({ name: '2028-29', startDate: '2028-06-01', endDate: '2029-04-30' });
});

test('a year that cannot be saved is explained at the right box', () => {
  const next = suggestNext(y, '2026-05-10');
  expect(yearProblems(next, [y])).toEqual({});
  expect(yearProblems({ ...next, name: ' ' }, [y]).name.key).toBe('fieldErrors.REQUIRED');
  expect(yearProblems({ ...next, name: '2025-26' }, [y]).name.key).toBe('years.nameTaken');
  expect(yearProblems({ ...next, endDate: '2026-05-01' }, [y]).endDate.key).toBe('fieldErrors.END_BEFORE_START');
  expect(yearProblems({ ...next, startDate: '2026-04-30' }, [y]).startDate).toEqual({ key: 'years.overlap', params: { name: '2025-26' } });
});
