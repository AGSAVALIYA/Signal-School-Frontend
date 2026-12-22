import { useState } from 'react';
import { Button, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import AppDialog from '../../shared/components/AppDialog';
import MonthCalendar, { CalendarLegend } from '../../shared/components/MonthCalendar';
import { ErrorState } from '../../shared/components/ui';
import { todayISO } from '../../shared/utils/format';

// The class's month, to choose a day: how many came, which days were forgotten, which are holidays. Without internet the
// days can still be chosen.
export default function ClassCalendar({ section, date, year, onPick, onClose }) {
  const { t } = useTranslation();
  const today = todayISO();
  const [month, setMonth] = useState(date.slice(0, 7));
  const last = year && year.endDate < today ? year.endDate : today;
  const first = year?.startDate ?? date;
  const q = useGet('/attendance/calendar', { sectionId: section.id, month });
  const days = q.data?.data.days ?? [];
  const words = { off: t('students.dayOff'), missing: t('attendance.forgotten') };
  const look = Object.fromEntries(
    days.map((d) => {
      const taken = d.present !== undefined;
      return [
        d.date,
        {
          look: taken ? 'taken' : words[d.state] ? d.state : undefined,
          sign: taken ? d.present : d.state === 'missing' ? '!' : undefined,
          word: [taken ? t('today.came', { present: d.present, total: d.present + d.absent + d.leave }) : words[d.state], d.holiday].filter(Boolean).join(', '),
        },
      ];
    }),
  );
  const states = new Set(days.map((d) => (d.present !== undefined ? 'taken' : d.state)));
  const sample = days.find((d) => d.present !== undefined)?.present;
  const legend = [
    states.has('taken') && ['taken', sample, t('attendance.howMany')],
    states.has('missing') && ['missing', '!', t('attendance.forgotten')],
    states.has('off') && ['off', '', t('students.dayOff')],
  ].filter(Boolean);
  return (
    <AppDialog onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="class-calendar-title">
      <DialogTitle id="class-calendar-title">{t('attendance.whichDay', { name: section.name })}</DialogTitle>
      <DialogContent sx={{ px: { xs: 2, sm: 3 }, pb: 1 }}>
        <MonthCalendar
          level="h3"
          month={month}
          onMonth={setMonth}
          first={first.slice(0, 7)}
          last={last.slice(0, 7)}
          days={look}
          chosen={date}
          closed={(d) => d > last || d < first}
          onPick={onPick}
        />
        {q.isError && !q.data && <ErrorState error={q.error} onRetry={q.refetch} />}
        {legend.length > 0 && <CalendarLegend items={legend} />}
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        {date !== today && last === today && <Button onClick={() => onPick(today)}>{t('nav.today')}</Button>}
        <Button onClick={onClose}>{t('common.cancel')}</Button>
      </DialogActions>
    </AppDialog>
  );
}
