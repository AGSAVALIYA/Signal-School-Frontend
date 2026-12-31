import { useEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { Box, Button, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { DayWord, ErrorState } from '../../shared/components/ui';
import { Block } from '../../shared/components/pieces';
import MonthCalendar, { CalendarLegend } from '../../shared/components/MonthCalendar';
import { can } from '../../shared/utils/permissions';
import { fmtDay, todayISO } from '../../shared/utils/format';
import { childMonths } from './months';
import useMyClasses from './useMyClasses';

// The tapped day in words, with the way to that day's sheet for whoever may correct it.
function DayLine({ day, sheet }) {
  const { t } = useTranslation();
  const box = useRef(null);
  // Under a full month it would open below the edge of a phone.
  const date = day?.date;
  useEffect(() => void box.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), [date]);
  if (!day) return null;
  return (
    <Box ref={box} aria-live="polite" sx={{ mt: 1.5, pt: 1.25, borderTop: 1, borderColor: 'divider' }}>
      <Typography>
        <b>{fmtDay(day.date)}</b>
        <br />
        {(day.status || (!day.off && day.date <= todayISO())) && <DayWord status={day.status} />}
        {day.status && (day.off || day.holiday) && ', '}
        {day.holiday || (day.off && t('students.dayOff'))}
      </Typography>
      {day.remark && <Typography sx={{ overflowWrap: 'anywhere' }}>{day.remark}</Typography>}
      {sheet && (
        <Button component={RouterLink} to={`/attendance/${sheet}?date=${day.date}`} sx={{ ml: -2.25 }}>
          {t('students.openDay')}
        </Button>
      )}
    </Box>
  );
}

// One child's month as a calendar: which days the child came. A tapped day says more.
export default function MonthAttendance({ student: s, enrollments = [] }) {
  const { t } = useTranslation();
  const { access } = useAuth();
  const { selected, readOnly } = useYear();
  const { mine } = useMyClasses();
  const [range] = useState(() => childMonths(enrollments, selected));
  const [month, setMonth] = useState(range.start);
  const [chosen, setChosen] = useState(null);
  const q = useGet(`/students/${s.id}/attendance`, { month });
  const days = q.data?.data.days ?? [];
  const totals = q.data?.data.totals;
  const total = totals ? totals.present + totals.absent + totals.leave : 0;
  const today = todayISO();
  // Where the day was marked, else the class of that time.
  const placeOf = (d) =>
    d.sectionId ??
    (d.off ? null : enrollments.find((e) => e.academicYearId === selected?.id && e.enrolledOn <= d.date && (!e.exitedOn || d.date <= e.exitedOn))?.sectionId);
  const forgotten = (d) => !d.status && !d.off && d.date < today && placeOf(d);
  const look = Object.fromEntries(
    days.map((d) => [
      d.date,
      {
        // Attendance taken on a day off (a Sunday event) is told when tapped, but does not count.
        look: d.off ? 'off' : (d.status ?? undefined),
        sign: d.status && d.status !== 'P' && !d.off ? t(`attendance.short.${d.status}`) : undefined,
        word: [d.status ? t(`attendance.status.${d.status}`) : d.off ? t('students.dayOff') : forgotten(d) && t('attendance.notMarked'), d.holiday]
          .filter(Boolean)
          .join(', '),
      },
    ]),
  );
  const has = (test) => days.some(test);
  const legend = [
    has((d) => d.status === 'P' && !d.off) && ['P', '', t('attendance.status.P')],
    ...['LATE', 'L', 'A'].map((k) => has((d) => d.status === k && !d.off) && [k, t(`attendance.short.${k}`), t(`attendance.status.${k}`)]),
    has((d) => d.off) && ['off', '', t('students.dayOff')],
  ].filter(Boolean);
  const day = days.find((d) => d.date === chosen);
  const sheet = day && can(access, 'attendance.write') && !readOnly && day.date <= today && placeOf(day);
  return (
    <Block as="section" aria-label={t('students.monthOf', { month: dayjs(`${month}-01`).format('MMMM YYYY') })} sx={{ maxWidth: 440, px: { xs: 0.5, sm: 2 } }}>
      <MonthCalendar
        month={month}
        onMonth={(to) => (setMonth(to), setChosen(null))}
        first={range.first}
        last={range.last}
        note={totals ? (total ? t('students.monthCame', { present: totals.present, total }) : t('students.noAttendance')) : t('common.loading')}
        days={look}
        chosen={chosen}
        closed={(date) => !look[date]?.word}
        onPick={(date) => setChosen(date === chosen ? null : date)}
      />
      {q.isError && !q.data && <ErrorState error={q.error} onRetry={q.refetch} />}
      {legend.length > 0 && <CalendarLegend items={legend} />}
      <DayLine day={day} sheet={sheet && mine(sheet) ? sheet : null} />
    </Block>
  );
}
