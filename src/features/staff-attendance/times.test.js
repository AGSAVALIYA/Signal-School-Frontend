import { describe, expect, it } from 'vitest';
import { daysOf, hours, monthsOf, spanOf, staffTimeOf } from './times';
import { todayISO } from '../../shared/utils/format';

const day = (date, off = false) => ({ date, off, holiday: null, known: true });
const data = {
  today: '2026-12-30',
  days: [day('2026-11-30'), day('2026-12-29'), day('2026-12-30', true), day('2026-12-31', true)],
  staff: [{ userId: 1, name: 'Asha', days: { '2026-11-30': { in: '09:00', out: null, between: [] }, '2026-12-29': { absent: true } } }],
};

describe('times of the staff', () => {
  it('are written as hours', () => expect([hours(453), hours(60), hours(0), hours(null)]).toEqual(['7:33', '1:00', '–', '–']));
  it('start with today, for one person with the month', () => {
    const span = spanOf('2025-09-12');
    expect(span.startDate).toBe('2025-09-01');
    expect(staffTimeOf(new URLSearchParams(), span)).toMatchObject({ period: 'day', day: todayISO() });
    expect(staffTimeOf(new URLSearchParams('person=3'), span)).toMatchObject({ period: 'month' });
    expect(staffTimeOf(new URLSearchParams('month=2025-10'), span)).toMatchObject({ period: 'month', ask: { month: '2025-10' } });
  });
  it('list the days that say something, none in the future', () => {
    expect(daysOf(data).map((d) => [d.date, d.in ?? (d.absent ? 'absent' : 'off')])).toEqual([
      ['2026-11-30', '09:00'],
      ['2026-12-29', 'absent'],
      ['2026-12-30', 'off'],
    ]);
  });
  it('are counted by month', () => {
    const { months, rows } = monthsOf(data);
    expect([months, rows[0].months]).toEqual([['2026-11', '2026-12'], { '2026-11': 1, '2026-12': 0 }]);
  });
});
