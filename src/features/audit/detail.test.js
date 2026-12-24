import { describe, expect, it } from 'vitest';
import i18n from '../../i18n';
import { auditDetail } from './detail';

const { t } = i18n;

describe('the activity log', () => {
  it('says dates, numbers and codes in words', () => {
    expect(auditDetail(t, { action: 'attendance.save', summary: 'Std 1 A', after: { date: '2026-12-10', present: 16, absent: 1 } })).toBe(
      'Std 1 A, 10 Dec 2026, Present 16, Absent 1',
    );
    expect(auditDetail(t, { action: 'student.leave', summary: 'Asha', after: { reason: 'dropped_out' } })).toBe(`Asha, ${t('students.reasons.dropped_out')}`);
    expect(auditDetail(t, { action: 'student.import', after: { count: 1 } })).toBe(t('students.count', { count: 1 }));
    expect(auditDetail(t, { action: 'holiday.create', summary: 'Diwali', after: { date: '2026-11-08', endDate: '2026-11-12' } })).toBe(
      'Diwali, 8 Nov 2026 – 12 Nov 2026',
    );
  });

  it('copes with entries that hold less', () => {
    expect(auditDetail(t, { action: 'attendance.save', summary: 'Std 1 A', after: null })).toBe('Std 1 A');
    expect(auditDetail(t, { action: 'section.update', summary: 'Std 1 A', after: { name: 'x' } })).toBe('Std 1 A');
  });
});
