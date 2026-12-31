import { hours } from '../staff-attendance/times';

// The numbers of the time, as [name, value], on the screen and on paper.
export const figuresOf = (t, { totals: x }) => [
  [t('work.topicsDone'), x.planned ? `${t('common.of', { done: x.done, total: x.planned })} (${Math.round((100 * x.done) / x.planned)}%)` : '–'],
  [t('work.activitiesTitle'), x.activities],
  [t('work.photosTitle'), x.photos],
  [t('work.registers'), x.registers],
  [t('work.diaryNotes'), x.notes],
  ...(x.attendance
    ? [
        [t('work.daysPresent'), t('work.presentAbsent', { came: x.attendance.came, absent: x.attendance.absent })],
        [t('staffAttendance.hours'), hours(x.attendance.minutes)],
      ]
    : []),
];
