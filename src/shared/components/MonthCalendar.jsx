import dayjs from 'dayjs';
import { Box, IconButton, Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { I } from '../../theme/icons';
import { layer } from '../../theme/theme';
import { SPRING } from '../motion/springs';
import { todayISO } from '../utils/format';

export const addMonths = (month, n) => dayjs(`${month}-01`).add(n, 'month').format('YYYY-MM');
const datesOf = (month) => Array.from({ length: dayjs(`${month}-01`).daysInMonth() }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);

// What a day can look like. Coming to school is the normal case and stays pale; what matters catches the eye. The colour
// is never alone: absent, leave, late and forgotten days carry a sign as well.
export const dayLook = (th) => {
  const { success, warning, error, text } = th.palette;
  const pale = { backgroundColor: success.light, color: success.dark };
  const orange = { backgroundColor: warning.light, color: warning.dark };
  return {
    P: pale,
    LATE: pale,
    taken: pale,
    A: { backgroundColor: error.main, color: '#fff' },
    L: orange,
    missing: orange,
    off: { backgroundColor: th.md.surfaceHigh, color: text.secondary },
  };
};

const Days = styled('div')(({ theme: th }) => ({
  display: 'grid',
  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
  gap: 2,
  textAlign: 'center',
  color: th.palette.text.secondary,
  '& .day': {
    height: 46,
    padding: 0,
    display: 'grid',
    alignContent: 'center',
    lineHeight: 1.15,
    font: 'inherit',
    color: 'inherit',
    border: 0,
    borderRadius: 12,
    background: 'none',
    fontVariantNumeric: 'tabular-nums',
  },
  '& .day small': { fontSize: '0.75rem', fontWeight: 700 },
  '& [data-look]': { fontWeight: 700 },
  '& [data-look=off]': { fontWeight: 400 },
  ...Object.fromEntries(Object.entries(dayLook(th)).map(([k, v]) => [`& [data-look=${k}]`, v])),
  '& [aria-current]': { boxShadow: `inset 0 0 0 2px ${th.palette.primary.main}`, fontWeight: 700 },
  '& button.day': {
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    ...layer,
    position: 'relative',
    transition: `border-radius ${SPRING.corner}`,
    '@media (hover: hover)': { ...layer['@media (hover: hover)'], '&:hover': { borderRadius: 23 } },
    '&:active': { borderRadius: 23 },
    '&:focus-visible': { outline: `3px solid ${th.palette.primary.main}`, outlineOffset: 1 },
  },
  '& [aria-pressed=true]': { outline: `3px solid ${th.palette.text.primary}`, outlineOffset: -1 },
}));

// A month as on the wall: seven columns, one box per day.
//   days: { '2026-12-10': { look: 'A', sign: 'A', word: 'Absent' } } – what is known; the boxes stand there before it loads
//   first, last: the months one can turn to; onPick(date): makes the days buttons, except those `closed(date)` says no to
export default function MonthCalendar({ month, onMonth, first, last, note, days = {}, chosen, onPick, closed = () => false, level = 'h2' }) {
  const { t } = useTranslation();
  const dates = datesOf(month);
  const today = todayISO();
  const weekdays = Array.from({ length: 7 }, (_, i) => dayjs().day(i).format('dd'));
  return (
    <>
      <Stack direction="row" sx={{ alignItems: 'center', mx: -1.25 }}>
        <IconButton aria-label={t('students.previousMonth')} disabled={month <= first} onClick={() => onMonth(addMonths(month, -1))}>
          <I.chevron sx={{ transform: 'rotate(180deg)' }} />
        </IconButton>
        <Typography variant="h2" component={level} aria-live="polite" sx={{ flex: 1, textAlign: 'center' }}>
          {dayjs(`${month}-01`).format('MMMM YYYY')}
        </Typography>
        <IconButton aria-label={t('students.nextMonth')} disabled={month >= last} onClick={() => onMonth(addMonths(month, 1))}>
          <I.chevron />
        </IconButton>
      </Stack>
      {note && <Typography sx={{ textAlign: 'center', color: 'text.secondary', mb: 1 }}>{note}</Typography>}
      <Days>
        {weekdays.map((w, i) => (
          <Box key={i} aria-hidden sx={{ fontSize: '0.85rem' }}>
            {w}
          </Box>
        ))}
        {dates.map((date, i) => {
          const d = days[date] ?? {};
          const box = {
            className: 'day',
            'data-look': d.look,
            'aria-current': date === today ? 'date' : undefined,
            style: i ? undefined : { gridColumnStart: dayjs(date).day() + 1 },
          };
          const opens = onPick && !closed(date);
          const inside = (
            <>
              {i + 1}
              {opens && <span className="spoken">{[dayjs(date).format(' MMMM'), d.word].filter(Boolean).join(': ')}</span>}
              {d.sign && <small aria-hidden={opens || undefined}>{d.sign}</small>}
            </>
          );
          if (!opens)
            return (
              <span key={date} {...box} title={d.word}>
                {inside}
              </span>
            );
          return (
            <button key={date} type="button" {...box} aria-pressed={date === chosen} onClick={() => onPick(date)}>
              {inside}
            </button>
          );
        })}
      </Days>
    </>
  );
}

// What the colours of this month mean; only those that occur. items: [look, sign, word]
export function CalendarLegend({ items }) {
  return (
    <Stack direction="row" sx={{ columnGap: 2, rowGap: 0.5, flexWrap: 'wrap', mt: 1.25, color: 'text.secondary', fontSize: '0.92rem' }}>
      {items.map(([look, sign, word]) => (
        <Box key={word} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
          <Box
            aria-hidden
            component="span"
            sx={(th) => ({
              minWidth: 20,
              height: 20,
              px: 0.4,
              borderRadius: '6px',
              display: 'grid',
              placeItems: 'center',
              fontSize: '0.75rem',
              fontWeight: 700,
              ...dayLook(th)[look],
            })}
          >
            {sign}
          </Box>
          {word}
        </Box>
      ))}
    </Stack>
  );
}
