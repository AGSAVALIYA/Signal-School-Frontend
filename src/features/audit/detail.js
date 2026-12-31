import { fmtDate } from '../../shared/utils/format';

const range = (from, to) => (to && to !== from ? `${fmtDate(from)} – ${fmtDate(to)}` : fmtDate(from));
const day = (t, a) => [a.date && fmtDate(a.date)];

// What an entry says besides the names in `summary`: the server keeps dates, numbers and codes, here they become words of the
// reader's language.
const MORE = {
  'attendance.save': (t, a) => [
    ...day(t, a),
    a.present !== undefined && `${t('attendance.status.P')} ${a.present}`,
    a.absent !== undefined && `${t('attendance.status.A')} ${a.absent}`,
  ],
  'student.leave': (t, a) => [a.reason && t(`students.reasons.${a.reason}`)],
  'student.import': (t, a) => [a.count !== undefined && t('students.count', { count: a.count })],
  'student.names': (t, a) => [a.count !== undefined && t('students.count', { count: a.count })],
  'student.add_document': (t, a) => [a.type && t(`documents.types.${a.type}`)],
  'student.open_document': (t, a) => [a.type && t(`documents.types.${a.type}`)],
  'student.delete_document': (t, a) => [a.type && t(`documents.types.${a.type}`)],
  'section.numbers': (t, a) => [a.count !== undefined && t('students.count', { count: a.count })],
  'year.promotions': (t, a) => [a.count !== undefined && t('students.count', { count: a.count })],
  'year.start': (t, a) => [a.count > 0 && t('students.count', { count: a.count })],
  'marks.save': (t, a) => [a.term && t(`marks.terms.${a.term}`)],
  'role.update': (t, a) => [a.role && t(`staff.roles.${a.role}`)],
  'user.create': (t, a) => [a.role && t(`staff.roles.${a.role}`)],
  'holiday.create': (t, a) => [a.date && range(a.date, a.endDate)],
  'holiday.delete': (t, a) => [a.date && fmtDate(a.date), a.count > 1 && t('holidays.days', { count: a.count })],
  'diary.student': day,
  'diary.class': day,
  'diary.delete': day,
  'school.update': (t, a) => [a.logo && t('audit.logo')],
};

export const auditDetail = (t, { action, summary, after }) => [summary, ...(MORE[action]?.(t, after ?? {}) ?? [])].filter(Boolean).join(', ');
