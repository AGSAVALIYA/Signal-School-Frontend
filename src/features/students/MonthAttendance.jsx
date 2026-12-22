import { useState } from 'react';
import dayjs from 'dayjs';
import { Box, Card, CardContent, IconButton, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { Query } from '../../shared/components/ui';
import { monthISO } from '../../shared/utils/format';
import { useIcons } from '../../theme/LookContext';
import { addMonths, childMonths } from './months';

const TONE = { P: 'success', A: 'error', L: 'warning', LATE: 'info' };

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
  const title = month === monthISO() ? t('students.monthTitle') : t('students.monthOf', { month: name });
  return (
    <Card>
      <CardContent sx={{ display: 'grid', gap: 2 }}>
        <Typography variant="h3">{title}</Typography>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', maxWidth: 420 }}>
          <IconButton aria-label={t('students.previousMonth')} disabled={month <= range.first} onClick={() => setMonth(addMonths(month, -1))}>
            <I.chevron sx={{ transform: 'rotate(180deg)' }} />
          </IconButton>
          <Typography aria-live="polite" sx={{ fontWeight: 600 }}>
            {name}
          </Typography>
          <IconButton aria-label={t('students.nextMonth')} disabled={month >= range.last} onClick={() => setMonth(addMonths(month, 1))}>
            <I.chevron />
          </IconButton>
        </Stack>
        <Query q={q}>
          {({ data }) => {
            const blanks = dayjs(data.days[0].date).day();
            const { present, absent, leave, percent } = data.totals;
            return (
              <>
                <Box role="list" aria-label={title} sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5, maxWidth: 420 }}>
                  {weekdays.map((w, i) => (
                    <Typography key={i} variant="caption" aria-hidden sx={{ textAlign: 'center', color: 'text.secondary' }}>
                      {w}
                    </Typography>
                  ))}
                  {Array.from({ length: blanks }, (_, i) => (
                    <Box key={`b${i}`} aria-hidden />
                  ))}
                  {data.days.map((d) => {
                    const word = d.status ? t(`attendance.status.${d.status}`) : d.off ? t('students.dayOff') : t('attendance.notMarked');
                    return (
                      <Box
                        key={d.date}
                        role="listitem"
                        title={d.holiday || word}
                        aria-label={`${dayjs(d.date).format('D MMM')}: ${[word, d.holiday].filter(Boolean).join(', ')}`}
                        sx={{
                          aspectRatio: '1',
                          borderRadius: 1,
                          display: 'grid',
                          placeItems: 'center',
                          alignContent: 'center',
                          fontSize: '0.85rem',
                          fontWeight: d.status ? 700 : 400,
                          // Attendance taken on a day off (a Sunday event) is shown, but does not count in the percentage.
                          bgcolor: d.off ? 'action.hover' : d.status ? `${TONE[d.status]}.main` : 'transparent',
                          color: d.off ? 'text.secondary' : d.status ? `${TONE[d.status]}.contrastText` : 'text.primary',
                          border: !d.off && !d.status ? 1 : 0,
                          borderColor: 'divider',
                        }}
                      >
                        <span>{Number(d.date.slice(8))}</span>
                        {d.status && (
                          <Box component="span" sx={{ fontSize: '0.75rem', lineHeight: 1 }}>
                            {t(`attendance.short.${d.status}`)}
                          </Box>
                        )}
                      </Box>
                    );
                  })}
                </Box>
                <Typography>{percent === null ? t('students.noAttendance') : t('students.monthTotals', { present, absent, leave, percent })}</Typography>
              </>
            );
          }}
        </Query>
      </CardContent>
    </Card>
  );
}
