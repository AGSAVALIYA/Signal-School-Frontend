import dayjs from 'dayjs';
import { monthISO, todayISO } from '../../shared/utils/format';

export const addMonths = (month, n) => dayjs(`${month}-01`).add(n, 'month').format('YYYY-MM');

// The months one child can have attendance in, and the one to show first: this month while the child studies here,
// else the last month in the year on screen (a past year) or before the child left.
export function childMonths(enrollments, year, today = todayISO()) {
  const now = today.slice(0, 7);
  if (!enrollments.length) return { first: now, last: now, start: now };
  const from = enrollments.map((e) => monthISO(e.enrolledOn)).sort()[0];
  const to = enrollments
    .map((e) => monthISO(e.exitedOn && e.exitedOn < today ? e.exitedOn : today))
    .sort()
    .at(-1);
  const first = from < now ? from : now;
  const last = to > first ? to : first;
  const inYear = enrollments.find((e) => e.academicYearId === year?.id);
  const wanted = inYear?.exitedOn && inYear.exitedOn < today ? inYear.exitedOn : year && year.endDate < today ? year.endDate : today;
  const start = monthISO(wanted);
  return { first, last, start: start < first ? first : start > last ? last : start };
}
