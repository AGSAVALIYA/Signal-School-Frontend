import { describe, expect, it } from 'vitest';
import { chunks, isReady, toImport } from './importRows';
import { addMonths } from '../../shared/components/MonthCalendar';
import { childMonths } from './months';
import monthMessage from './monthMessage';
import { formErrors, schemaFor, toBody, toForm } from './studentSchema';

const TODAY = '2026-12-22';
const thisYear = { id: 3, startDate: '2026-06-01', endDate: '2027-04-30' };
const lastYear = { id: 2, startDate: '2025-06-01', endDate: '2026-04-30' };
const now = { academicYearId: 3, enrolledOn: '2026-06-15', exitedOn: null };
const before = { academicYearId: 2, enrolledOn: '2025-06-15', exitedOn: '2026-04-30' };

describe('months of the attendance calendar', () => {
  it('opens this month for a child who studies here, back to the first school month', () => {
    expect(childMonths([now, before], thisYear, TODAY)).toEqual({ first: '2025-06', last: '2026-12', start: '2026-12' });
  });
  it('opens the last month of the past year on screen', () => {
    expect(childMonths([now, before], lastYear, TODAY).start).toBe('2026-04');
  });
  it('opens the month in which a child left, and nothing after it', () => {
    expect(childMonths([before], thisYear, TODAY)).toEqual({ first: '2025-06', last: '2026-04', start: '2026-04' });
    expect(childMonths([{ ...now, exitedOn: '2026-09-10' }], thisYear, TODAY).start).toBe('2026-09');
  });
  it('steps over the end of a calendar year', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });
});

describe('student form', () => {
  const filled = { ...toForm(null, 7), name: ' Asha ' };
  it('asks for a class only when the child has one this year', () => {
    const noClass = { ...filled, classSectionId: null };
    expect(schemaFor(true).safeParse(noClass).success).toBe(false);
    expect(schemaFor(false).safeParse(noClass).success).toBe(true);
  });
  it('sends an approximate age as a birth year, and empty boxes as nothing', () => {
    const body = toBody({ ...filled, dobUnknown: true, approxAge: 8, dob: '2018-01-01' });
    expect(body).toMatchObject({ dob: null, dobIsApproximate: true, estimatedBirthYear: new Date().getFullYear() - 8, guardianName: null });
    expect(body).not.toHaveProperty('dobUnknown');
  });
  it('keeps the register number and leaves the class alone for a child without one', () => {
    const body = toBody({ ...filled, grNumber: '' }, { id: 1, enrollment: null });
    ['grNumber', 'classSectionId', 'rollNumber'].forEach((k) => expect(body).not.toHaveProperty(k));
  });
  it('shows server errors at the box the user sees', () => {
    expect(formErrors({ code: 'VALIDATION', fields: { estimatedBirthYear: 'INVALID', name: 'REQUIRED' } }).fields).toEqual({
      approxAge: 'INVALID',
      name: 'REQUIRED',
    });
    expect(formErrors({ code: 'NETWORK' }).fields).toEqual({});
  });
});

describe('import', () => {
  it('sends the good rows in parts, without the class name', () => {
    const rows = Array.from({ length: 450 }, (_, i) => ({ row: i + 2, errors: i ? {} : { name: 'REQUIRED' }, data: { name: `C${i}`, className: 'Std 1 A' } }));
    const parts = chunks(rows.filter(isReady));
    expect(parts.map((p) => p.length)).toEqual([200, 200, 49]);
    expect(toImport(parts[0][0])).toEqual({ name: 'C1' });
    expect(chunks([])).toEqual([]);
  });
});

it('the month message names the days the child was missed', () => {
  const t = (key, p) => `${key.slice(8)}(${Object.values(p ?? {}).join('|')})`;
  const days = [
    { date: '2026-12-01', status: 'P' },
    { date: '2026-12-02', status: 'LATE' },
    { date: '2026-12-03', status: 'A' },
    { date: '2026-12-04', status: 'L' },
    { date: '2026-12-06', status: 'A', off: true }, // a Sunday event does not count
    { date: '2026-12-17', status: 'A' },
  ];
  const write = (list, totals) => monthMessage(t, 'en', { name: 'Asha', school: 'Signal Shala', month: '2026-12', days: list, totals });
  expect(write(days, { present: 2, absent: 2, leave: 1 })).toBe(
    'monthMessage(Asha|Signal Shala|2|5|December 2026) monthAbsent(3, 17) monthLeave(4) monthPlease()',
  );
  expect(write(days.slice(0, 2), { present: 2, absent: 0, leave: 0 })).toBe('monthMessage(Asha|Signal Shala|2|2|December 2026) monthThanks()');
});
