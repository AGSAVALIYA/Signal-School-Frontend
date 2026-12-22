import { useState } from 'react';
import dayjs from 'dayjs';
import { Box, IconButton, Stack, Typography } from '@mui/material';
import { darken } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { Query } from '../../shared/components/ui';
import { SignalLegend } from '../../shared/components/ClassLines';
import { useIcons } from '../../theme/LookContext';
import { addMonths, childMonths } from './months';

// Coming to school is the normal case and stays pale; absent and leave catch the eye.
const dayColours = (th, status) =>
  ({
    P: { bgcolor: '#DDF0E3', color: darken(th.palette.success.main, 0.25) },
    LATE: { bgcolor: '#DDF0E3', color: darken(th.palette.success.main, 0.25) },
    A: { bgcolor: th.palette.error.main, color: '#fff' },
    L: { bgcolor: '#FFD48A', color: '#4A2C00' },
  })[status];

// One child's month as a calendar: easy to show a guardian which days the child came.
export default function MonthAttendance({ studentId, enrollments = [] }) {
  const { t } = useTranslation();
  const I = useIcons();
  const { selected } = useYear();
  const [range] = useState(() => childMonths(enrollments, selected));
  const [month, setMonth] = useState(range.start);
  const q = useGet(`/students/${studentId}/attendance`, { month });
  const weekdays = Array.from({ length: 7 }, (_, i) => dayjs().day(i).format('dd'));
  const name = dayjs(`${month}-01`).format('MMMM YYYY');
  return (
    <Box component="section" aria-label={t('students.monthOf', { month: name })} sx={{ maxWidth: 440 }}>
      <Stack direction="row" sx={{ alignItems: 'center', mx: -1.25 }}>
        <IconButton aria-label={t('students.previousMonth')} disabled={month <= range.first} onClick={() => setMonth(addMonths(month, -1))}>
          <I.chevron sx={{ transform: 'rotate(180deg)' }} />
        </IconButton>
        <Typography variant="h2" aria-live="polite" sx={{ flex: 1, textAlign: 'center' }}>
          {name}
        </Typography>
        <IconButton aria-label={t('students.nextMonth')} disabled={month >= range.last} onClick={() => setMonth(addMonths(month, 1))}>
          <I.chevron />
        </IconButton>
      </Stack>
      <Query q={q}>
        {({ data }) => {
          const blanks = dayjs(data.days[0].date).day();
          const { present, absent, leave } = data.totals;
          const total = present + absent + leave;
          return (
            <>
              <Typography sx={{ textAlign: 'center', color: 'text.secondary', mb: 1 }}>
                {total ? t('students.monthCame', { present, total }) : t('students.noAttendance')}
              </Typography>
              <Box role="list" sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
                {weekdays.map((w, i) => (
                  <Typography key={i} aria-hidden sx={{ textAlign: 'center', fontSize: '0.85rem', color: 'text.secondary' }}>
                    {w}
                  </Typography>
                ))}
                {Array.from({ length: blanks }, (_, i) => (
                  <span key={`b${i}`} aria-hidden />
                ))}
                {data.days.map((d) => {
                  const word = d.status ? t(`attendance.status.${d.status}`) : d.off ? t('students.dayOff') : t('attendance.notMarked');
                  return (
                    <Box
                      key={d.date}
                      role="listitem"
                      title={d.holiday || word}
                      aria-label={`${dayjs(d.date).format('D MMM')}: ${[word, d.holiday].filter(Boolean).join(', ')}`}
                      sx={(th) => ({
                        height: 36,
                        display: 'grid',
                        placeItems: 'center',
                        borderRadius: `${Math.min(th.look.radius, 6)}px`,
                        fontWeight: d.status ? 700 : 400,
                        color: 'text.secondary',
                        // Attendance taken on a day off (a Sunday event) is shown, but does not count.
                        ...(d.status && !d.off && dayColours(th, d.status)),
                      })}
                    >
                      {Number(d.date.slice(8))}
                    </Box>
                  );
                })}
              </Box>
              {(absent > 0 || leave > 0) && <SignalLegend />}
            </>
          );
        }}
      </Query>
    </Box>
  );
}
