import { useState } from 'react';
import dayjs from 'dayjs';
import { Box, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import MonthCalendar from '../../shared/components/MonthCalendar';
import SectionSelect from '../../shared/components/SectionSelect';
import Segments from '../../shared/components/Segments';
import { todayISO } from '../../shared/utils/format';
import { I } from '../../theme/icons';
import ClassCalendar from './ClassCalendar';
import { PERIODS, monthsOf, rangeText, stepOf, switchTo } from './registerTime';

const monthName = (month) => dayjs(`${month}-01`).format('MMMM YYYY');

// A day for all classes together: the plain month. For one class its own calendar says how many came.
function DayCalendar({ section, date, year, onPick, onClose }) {
  const { t } = useTranslation();
  const [month, setMonth] = useState(date.slice(0, 7));
  if (section) return <ClassCalendar section={section} date={date} year={year} onPick={onPick} onClose={onClose} />;
  const today = todayISO();
  const first = year?.startDate ?? date;
  const last = year && year.endDate < today ? year.endDate : today;
  return (
    <AppDialog onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="day-calendar-title">
      <DialogTitle id="day-calendar-title">{t('attendance.register.whichDay')}</DialogTitle>
      <DialogContent sx={{ px: { xs: 0.5, sm: 3 }, pb: 1 }}>
        <MonthCalendar
          level="h3"
          month={month}
          onMonth={setMonth}
          first={first.slice(0, 7)}
          last={last.slice(0, 7)}
          chosen={date}
          closed={(d) => d > last || d < first}
          onPick={onPick}
        />
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <DialogCancel />
      </DialogActions>
    </AppDialog>
  );
}

// A field that says a day or a week and opens the calendar.
function DateField({ label, text, onClick }) {
  return (
    <TextField
      className="pill"
      id="register-day"
      label={label}
      value={text}
      slotProps={{
        input: {
          inputComponent: 'button',
          startAdornment: <I.date sx={{ color: 'text.secondary' }} />,
          sx: { '& button': { height: 'auto', textAlign: 'start', cursor: 'pointer' } },
        },
        htmlInput: {
          type: 'button',
          'aria-haspopup': 'dialog',
          'aria-label': `${label}: ${text}`,
          onClick,
          children: text.replace(/(\d) (?=\D)(?!–)/g, '$1\u00a0'),
        },
      }}
    />
  );
}

function Arrow({ name, back, to, onStep }) {
  const Icon = I.chevron;
  return (
    <IconButton aria-label={name} disabled={!to} onClick={() => onStep(to)} sx={{ flexShrink: 0, width: 48, height: 48, bgcolor: 'background.paper' }}>
      <Icon sx={back ? { transform: 'rotate(180deg)' } : undefined} />
    </IconButton>
  );
}

// Which class, and of what time. `set(changes)` writes them into the address. `classes={false}`: only the time.
export default function RegisterFilter({ time, year, section, all = false, loading, classes = true, set }) {
  const { t } = useTranslation();
  const [picking, setPicking] = useState(false);
  const { period } = time;
  const words = (key) => t(`attendance.register.${key}`);
  const months = monthsOf(year);
  return (
    <Box
      className="no-print"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 1.5,
        mb: 2.5,
        alignItems: 'flex-end',
        '& .time': { flex: { xs: '1 1 100%', md: '1 1 18rem' }, maxWidth: { md: '25rem' } },
      }}
    >
      {classes && (
        <SectionSelect
          className="pill"
          allowAll={!loading}
          value={all ? null : section?.id}
          onChange={(id) => set({ section: id ?? 'all' })}
          sx={{ flex: { xs: '1 1 100%', md: '0 1 200px' } }}
        />
      )}
      <Segments
        kind="choice"
        aria-label={words('time')}
        items={PERIODS.map((value) => ({ value, label: words(value) }))}
        value={period}
        onChange={(to) => set(switchTo(to, time, year))}
        sx={{
          flex: { xs: '1 1 100%', md: '0 0 auto' },
          minWidth: { md: 0 },
          // The words stand on the line of the fields beside them.
          '& button': { lineHeight: 1.4375, minHeight: { xs: 50, md: 56 }, px: { xs: 1, sm: 1.75 }, fontSize: { xs: 'min(1rem, 4.7vw)', sm: '1rem' } },
        }}
      />
      {period === 'dates' ? (
        <Box className="time" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
          {['from', 'to'].map((key) => (
            <TextField
              key={key}
              type="date"
              label={words(key)}
              value={time[key]}
              onChange={(e) => e.target.value && set({ [key]: e.target.value })}
              error={key === 'to' && time.wrong}
              helperText={key === 'to' && time.wrong ? words('toBeforeFrom') : undefined}
              slotProps={{ htmlInput: { min: year?.startDate, max: year?.endDate } }}
              // Side by side on a phone, one under the other with large letters.
              sx={{ flex: '1 1 9.5rem', width: 'auto', '& .MuiFormHelperText-root': { position: 'absolute', top: '100%' } }}
            />
          ))}
        </Box>
      ) : (
        <Box className="time" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Arrow back name={words(`previous.${period}`)} to={stepOf(time, -1, year)} onStep={set} />
          {period === 'month' ? (
            <TextField
              select
              className="pill"
              label={words('month')}
              value={months.includes(time.month) ? time.month : ''}
              onChange={(e) => set({ month: e.target.value })}
              // Also a month of another year (an old link) is named.
              slotProps={{ select: { displayEmpty: true, renderValue: () => monthName(time.month) } }}
            >
              {months.map((m) => (
                <MenuItem key={m} value={m}>
                  {monthName(m)}
                </MenuItem>
              ))}
            </TextField>
          ) : (
            <DateField
              label={words(period)}
              text={period === 'day' ? dayjs(time.day).format('ddd, D MMM') : rangeText(time.from, time.to)}
              onClick={() => setPicking(true)}
            />
          )}
          <Arrow name={words(`next.${period}`)} to={stepOf(time, 1, year)} onStep={set} />
        </Box>
      )}
      {picking && (
        <DayCalendar
          section={all ? null : section}
          date={time.day}
          year={year}
          onPick={(day) => {
            setPicking(false);
            set({ day });
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </Box>
  );
}
