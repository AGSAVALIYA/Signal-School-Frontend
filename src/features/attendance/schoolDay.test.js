import { describe, expect, it } from 'vitest';
import { isWaiting, onThisPhone } from './schoolDay';

const data = {
  date: '2026-12-23',
  holiday: { name: 'Yesterday', type: 'holiday' },
  sections: [
    { id: 1, name: 'Std 1 A', strength: 3, submittedAt: '2026-12-23T04:00:00Z', present: 3, absent: 0, leave: 0 },
    { id: 2, name: 'Std 2 A', strength: 3, submittedAt: null },
    { id: 3, name: 'Std 3 A', strength: 0, submittedAt: null },
  ],
};

describe('a school day on this phone', () => {
  it('does not show the numbers of yesterday as those of today when there is no internet', () => {
    const day = onThisPhone(data, { today: '2026-12-24', online: false, queued: [] });
    expect([day.date, day.holiday, day.sections[0].submittedAt, day.sections[0].present]).toEqual(['2026-12-24', null, null, null]);
    // With internet the server knows the day, also when the clock of the phone is wrong.
    expect(onThisPhone(data, { today: '2026-12-24', online: true, queued: [] }).date).toBe('2026-12-23');
  });

  it('counts a sheet that waits for internet as taken', () => {
    const rows = [{ status: 'P' }, { status: 'LATE' }, { status: 'A' }, { status: 'L' }];
    const queued = [{ sectionId: 2, date: '2026-12-23', clientMarkedAt: '2026-12-23T05:00:00Z', rows }];
    const [, second] = onThisPhone(data, { today: '2026-12-23', online: false, queued }).sections;
    expect(second).toMatchObject({ onPhone: true, present: 2, absent: 1, leave: 1, submittedAt: '2026-12-23T05:00:00Z' });
  });

  it('waits for no attendance of a class without children', () => {
    expect(data.sections.map(isWaiting)).toEqual([false, true, false]);
  });
});
