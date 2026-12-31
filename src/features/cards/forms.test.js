import { describe, expect, it } from 'vitest';
import { FORMS, changes, fillIn, linesOf, progress, termNow } from './forms';
import { classOnCard, coverOf, monthRows } from './paper';

describe('the two cards', () => {
  it('have a place on the paper for every line, from top to bottom', () => {
    for (const form of Object.values(FORMS)) {
      const rows = Object.values(form.rows);
      expect(rows.flat()).toHaveLength(linesOf(form).length);
      for (const page of rows) expect([...page].sort((a, b) => a - b)).toEqual(page);
    }
  });
  it('keep their numbers: what schools have saved belongs to them', () => {
    const counts = Object.fromEntries(Object.entries(FORMS).map(([k, f]) => [k, f.sections.map(([, , lines]) => lines.length)]));
    expect(counts).toEqual({ kg: [8, 5, 6, 5, 4, 3, 4, 2, 2, 4, 4, 4, 3], high: [5, 5, 6, 6, 4, 3, 5, 5, 5, 4, 6] });
  });
});

describe('filling in', () => {
  const form = FORMS.kg;
  it('fills only what is empty, with one grade or with the term before', () => {
    const one = fillIn(form, { '1.1.1': 'C' }, 1, 'A');
    expect([one['1.1.1'], one['13.3.1'], progress(form, one, 1)]).toEqual(['C', 'A', { done: 54, total: 54 }]);
    const next = fillIn(form, { ...one, '1.2.2': 'B' }, 2, null);
    expect([next['1.1.2'], next['1.2.2'], next['1.3.2']]).toEqual(['C', 'B', 'A']);
  });
  it('sends what changed; an emptied place is null', () => {
    expect(changes({ a: 'A', b: 'B', c: '' }, { a: 'A', b: 'C', c: 'x', d: 'y' })).toEqual({ b: 'B', c: null, d: null });
  });
});

describe('the term of today', () => {
  const year = { startDate: '2026-06-15', endDate: '2027-04-30' };
  it('goes with the school year', () => {
    expect(['2026-07-01', '2026-10-30', '2026-12-31', '2027-04-01'].map((day) => termNow(year, day))).toEqual([1, 2, 3, 4]);
  });
  it('does not need the year, which can come later than the class (slow internet)', () => {
    expect(termNow(null, '2026-07-01')).toBe(1);
  });
});

describe('what stands on the paper', () => {
  it('names the class as the card does', () => {
    expect(['Std 8', 'Std 10 B', 'Senior KG', 'Balwadi'].map(classOnCard)).toEqual(['८ वी', '१० वी B', 'मोठा शिशु', 'Balwadi']);
  });
  it('writes age and birthday, or the year when only that is known', () => {
    const year = { name: '2026-27', endDate: '2027-04-30' };
    const card = (student, today) => coverOf({ student, section: 'Std 9', year, today });
    expect(card({ name: 'Asha', dob: '2012-08-20' }, '2026-08-19')).toMatchObject({ age: '१३ वर्षे', born: '२०/०८/२०१२', year: '२०२६-२७' });
    expect(card({ name: 'Asha', dob: '2012-08-20' }, '2030-01-01').age).toBe('१४ वर्षे');
    expect(card({ name: 'Bala', estimatedBirthYear: 2013 }, '2026-08-19')).toMatchObject({ age: '१३ वर्षे', born: '२०१३ (अंदाजे)' });
    expect(card({ name: 'Dev' }, '2026-08-19')).toMatchObject({ age: '', born: '' });
  });
  it('puts each month in its column, June first; zero days are written, unknown ones are empty', () => {
    const [present, absent, weight] = monthRows({ 6: { present: 12, absent: 0, weight: 18.5 }, 4: { present: 3 } });
    expect(present).toEqual(['१२', '', '', '', '', '', '', '', '', '', '३', '']);
    expect([absent[0], absent[10], weight[0]]).toEqual(['०', '', '१८.५']);
  });
});
