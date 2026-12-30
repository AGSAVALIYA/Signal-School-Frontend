import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { byMonth, dayCount, hasRows, paperRows, schoolTotal } from './registerCounts';
import { monthsOf, rangeText, stepOf, switchTo, timeOf, timeText } from './registerTime';

const YEAR = { startDate: '2026-06-15', endDate: '2027-04-30' };
const read = (query, year = YEAR) => timeOf(new URLSearchParams(query), year);

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-30T10:00:00') }));
afterEach(() => vi.useRealTimers());

describe('the time in the address', () => {
  it('is the current month when nothing is said, and in a year that is over its last one', () => {
    expect(read('')).toMatchObject({ period: 'month', month: '2026-12', from: '2026-12-01', to: '2026-12-31', ask: { month: '2026-12' } });
    expect(read('', { startDate: '2025-06-15', endDate: '2026-04-30' })).toMatchObject({ month: '2026-04', outside: false });
  });
  it('still understands the old links', () => {
    expect(read('section=3&month=2026-11')).toMatchObject({ period: 'month', month: '2026-11' });
  });
  it('knows days and weeks from Monday to Sunday', () => {
    expect(read('period=day&day=2026-12-10').ask).toEqual({ from: '2026-12-10', to: '2026-12-10' });
    expect(read('period=week').ask).toEqual({ from: '2026-12-28', to: '2027-01-03' });
    expect(read('period=week&day=2027-01-03').from).toBe('2026-12-28'); // a Sunday ends its week
    expect(read('period=week&day=2027-04-30').ask).toEqual({ from: '2027-04-26', to: '2027-04-30' }); // the year ends on a Friday
  });
  it('takes other dates from the first day of the year to today', () => {
    expect(read('period=dates').ask).toEqual({ from: '2026-06-15', to: '2026-12-30' });
    expect(read('period=dates&from=2026-10-01&to=2026-09-30')).toMatchObject({ wrong: true, ask: null });
    expect(read('period=dates&from=2025-01-01&to=2025-02-01')).toMatchObject({ outside: true, ask: null });
    expect(read('period=dates&from=2026-06-01&to=2026-07-01').ask.from).toBe('2026-06-15');
    expect(read('period=dates&from=0202-12-01').from).toBe('0202-12-01'); // the year is being typed
  });
  it('ignores what is no date', () => {
    expect(read('period=day&day=2026-02-31').day).toBe('2026-12-30');
    expect(read('period=day&day=x').day).toBe('2026-12-30');
    expect(read('month=2026-13').month).toBe('2026-12');
    expect(read('period=nonsense').period).toBe('month');
  });
  it('says when a month is not in the year', () => {
    expect(read('month=2027-05')).toMatchObject({ outside: true, ask: null });
    expect(read('month=2026-06').outside).toBe(false); // the year starts in the middle of it
  });
});

describe('before, after and other kinds of time', () => {
  const step = (query, n) => stepOf(read(query), n, YEAR);
  it('goes on by one and stops at the ends of the year', () => {
    expect(step('period=day&day=2026-12-31', 1)).toEqual({ day: '2027-01-01' });
    expect(step('period=day&day=2026-06-15', -1)).toBeNull();
    expect(step('period=week&day=2026-12-30', -1)).toEqual({ day: '2026-12-21' });
    expect(step('period=week&day=2026-06-20', -1)).toBeNull();
    expect(step('period=week&day=2027-04-28', 1)).toBeNull();
    expect(step('month=2026-12', 1)).toEqual({ month: '2027-01' });
    expect(step('month=2027-04', 1)).toBeNull();
    expect(step('month=2026-06', -1)).toBeNull();
  });
  it('keeps the days in sight', () => {
    expect(switchTo('day', read(''), YEAR)).toEqual({ period: 'day', day: '2026-12-30', month: null });
    expect(switchTo('week', read('month=2026-11'), YEAR)).toEqual({ period: 'week', day: '2026-11-01', month: null });
    expect(switchTo('month', read('period=day&day=2026-10-05'), YEAR)).toEqual({ period: 'month', day: null, month: '2026-10' });
    expect(switchTo('day', read('month=2026-06'), YEAR).day).toBe('2026-06-15');
    expect(switchTo('dates', read('from=2026-10-01&period=day'), YEAR)).toEqual({
      period: 'dates',
      day: null,
      month: null,
      from: '2026-10-01',
      to: '2026-12-30',
    });
  });
  it('lists the months of the year', () => {
    expect(monthsOf(YEAR)).toHaveLength(11);
    expect(monthsOf(null)).toEqual([]);
  });
  it('is said in words', () => {
    expect(rangeText('2026-12-28', '2027-01-03')).toBe('28 Dec – 3 Jan');
    expect(rangeText('2026-12-07', '2026-12-13')).toBe('7 – 13 Dec');
    expect(timeText({ from: '2026-12-28', to: '2027-01-03' })).toBe('28 Dec 2026 – 3 Jan 2027');
    expect(timeText({ from: '2026-12-30', to: '2026-12-30' })).toBe('Wednesday, 30 December 2026');
    expect(timeText({ month: '2026-12' })).toBe('December 2026');
  });
});

describe('counting', () => {
  const days = [
    { date: '2026-11-30', off: false },
    { date: '2026-12-01', off: false },
    { date: '2026-12-02', off: false },
    { date: '2026-12-06', off: true },
  ];
  const students = [
    { studentId: 1, statuses: { '2026-11-30': 'P', '2026-12-01': 'LATE', '2026-12-02': 'A', '2026-12-06': 'P' } },
    { studentId: 2, statuses: { '2026-12-01': 'L' } },
  ];
  it('goes by month and leaves days off out', () => {
    const { months, rows, all } = byMonth({ days, students });
    expect(months).toEqual(['2026-11', '2026-12']);
    expect(rows[0].months['2026-12']).toEqual({ present: 1, marked: 2, percent: 50 });
    expect(rows[1].months['2026-11']).toEqual({ present: 0, marked: 0, percent: null });
    expect(all['2026-12']).toEqual({ present: 1, marked: 3, percent: 33 });
  });
  it('knows when there is nothing to print', () => {
    const day = (i, date) => hasRows({ days: [{ ...days[i], date: date ?? days[i].date }], students });
    expect(day(1)).toBe(true);
    expect(day(3)).toBe(false); // a day off
    expect(day(1, '2026-12-03')).toBe(false); // nobody took attendance
    expect(hasRows({ days, students: [] })).toBe(false);
    expect(hasRows({ sections: [] })).toBe(false);
  });
  it('counts a day and a school', () => {
    expect(dayCount(students, '2026-12-01')).toEqual({ present: 1, leave: 1, absent: 0, marked: 2 });
    const half = { children: 10, present: 9, leave: 0, absent: 9 };
    expect(schoolTotal([half, half])).toEqual({ children: 20, present: 18, leave: 0, absent: 18, percent: 50 });
    expect(schoolTotal([]).percent).toBeNull();
  });
});

describe('the printed page', () => {
  it('takes a class of 40 on one page and spreads more over two', () => {
    expect(paperRows(41)).toMatchObject({ pages: 1 });
    expect(paperRows(41).row * 41).toBeLessThanOrEqual(167);
    expect(paperRows(61).pages).toBe(2);
    expect(paperRows(61).row).toBeGreaterThan(5);
  });
  it('is not larger than needed for a small class', () => {
    expect(paperRows(6)).toEqual({ pages: 1, row: 7.5, font: 10 });
  });
});
