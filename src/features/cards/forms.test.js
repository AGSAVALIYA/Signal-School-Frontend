import { describe, expect, it } from 'vitest';
import { FORMS, changes, fillIn, linesOf, progress, progressOfYear, termNow } from './forms';
import { average, commentsOf, summaryOf } from './final';
import { classOnCard, coverOf, monthRows } from './paper';

describe('the five cards', () => {
  it('have a place on the paper for every line, from top to bottom', () => {
    for (const form of Object.values(FORMS)) {
      const rows = Object.values(form.rows);
      expect(rows.flat()).toHaveLength(linesOf(form).length);
      for (const page of rows) expect([...page].sort((a, b) => a - b)).toEqual(page);
    }
  });
  it('keep their numbers: what schools have saved belongs to them', () => {
    const counts = Object.fromEntries(Object.entries(FORMS).map(([k, f]) => [k, f.sections.map(([, , lines]) => lines.length)]));
    expect(counts).toEqual({
      jkg: [8, 5, 8, 6, 3, 2, 3, 4, 3, 3, 4, 4, 2],
      low: [8, 6, 8, 6, 3, 6, 3, 3, 3, 3, 4, 5],
      mid: [10, 7, 7, 7, 4, 6, 2, 3, 3, 4, 4, 5],
      kg: [8, 5, 6, 5, 4, 3, 4, 2, 2, 4, 4, 4, 3],
      high: [5, 5, 6, 6, 4, 3, 5, 5, 5, 4, 6],
    });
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

describe('the final report', () => {
  it('takes the average of grades, the better one in the middle', () => {
    expect([['A', 'B'], ['B', 'C'], ['A', 'C'], ['C', 'C', 'B'], [undefined, 'A', ''], [], [null]].map(average)).toEqual(['A', 'B', 'B', 'C', 'A', null, null]);
  });
  it('puts all terms together: by section, for the whole card, and how many lines have which grade', () => {
    const form = FORMS.low;
    let answers = fillIn(form, { '1.1.1': 'C', '1.1.1.note': 'more practice' }, 1, 'A');
    answers = fillIn(form, answers, 2, 'C');
    const { sections, whole, counts } = summaryOf(form, answers);
    expect(sections).toHaveLength(12);
    expect(sections[0]).toEqual({ letter: 'अ', title: 'ऐकणे व बोलणे', terms: ['A', 'C', null, null], year: 'B' });
    expect(whole).toEqual({ terms: ['A', 'C', null, null], year: 'B' });
    expect(counts.map((c) => c.terms)).toEqual([
      [57, 0, 0, 0],
      [0, 0, 0, 0],
      [1, 58, 0, 0],
    ]);
    expect(progressOfYear(form, answers)).toEqual({ done: 116, total: 232 });
  });
});

it('collects every comment: about the child first, then line by line', () => {
  const answers = {
    '1.2.4.note': 'last',
    '1.2.1.note': 'first',
    '3.1.2': 'B',
    'home.4.2.note': 'parents',
    'care.1.1.note': 'clean',
    'remark.2': 'A',
    'remark.1.note': 'only words',
    'about.2': 'cheerful',
    skills: 'draws',
    'skills.x': null,
  };
  expect(commentsOf(FORMS.low, answers).map((c) => [c.place, c.term, c.text])).toEqual([
    ['remark.1', 'सहामाही', 'only words'],
    ['remark.2', 'वार्षिक', 'अ (उत्तम)'],
    ['about.2', 'वार्षिक', 'cheerful'],
    ['skills', '', 'draws'],
    ['1.2.1', 'तिमाही', 'first'],
    ['1.2.4', 'वार्षिक', 'last'],
    ['care.1.1', 'सहामाही', 'clean'],
    ['home.4.2', 'वार्षिक', 'parents'],
  ]);
  expect(commentsOf(FORMS.low, {})).toEqual([]);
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
    expect(['Std 8', 'Std 10 B', 'Senior KG', 'Junior KG', 'Nursery', 'Balwadi'].map(classOnCard)).toEqual([
      '८ वी',
      '१० वी B',
      'मोठा शिशु',
      'छोटा शिशु',
      'नर्सरी',
      'Balwadi',
    ]);
    expect(['Std 1', 'Std 2 A', 'Std 3', 'Std 4', 'Std 5'].map(classOnCard)).toEqual(['१ ली', '२ री A', '३ री', '४ थी', '५ वी']);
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
