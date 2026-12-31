import { styled } from '@mui/material/styles';
import { visuallyHidden } from '@mui/utils';
import { useTranslation } from 'react-i18next';
import { CalendarLegend } from '../../shared/components/MonthCalendar';
import { SPRING } from '../../shared/motion/springs';
import { monthName, monthShort } from '../../shared/utils/format';
import { layer } from '../../theme/theme';

const Months = styled('div')(({ theme: th }) => {
  const { success, warning, text } = th.palette;
  return {
    display: 'grid',
    gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
    [th.breakpoints.up('md')]: { gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' },
    gap: 3,
    padding: 8,
    borderRadius: 24,
    backgroundColor: th.md.surface,
    ...(th.md.strong && { border: `1px solid ${th.md.outline}` }),
    '& button': {
      ...layer,
      position: 'relative',
      minHeight: 54,
      padding: '4px 0',
      border: 0,
      borderRadius: 12,
      font: 'inherit',
      fontWeight: 700,
      lineHeight: 1.2,
      cursor: 'pointer',
      WebkitTapHighlightColor: 'transparent',
      color: text.secondary,
      backgroundColor: th.md.surfaceHigh,
      transition: `border-radius ${SPRING.corner}`,
      '@media (hover: hover)': { ...layer['@media (hover: hover)'], '&:hover': { borderRadius: 23 } },
      '&:active': { borderRadius: 23 },
      '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: 1 },
    },
    '& small': { display: 'block', fontSize: '0.78rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
    '& [data-look=done]': { backgroundColor: success.light, color: success.dark },
    '& [data-look=open]': { backgroundColor: warning.light, color: warning.dark },
    '& [data-look=now]': { backgroundColor: th.md.primaryContainer, color: th.md.onPrimaryContainer },
    '& [aria-pressed=true]': { outline: `3px solid ${text.primary}`, outlineOffset: -1 },
  };
});

// All taught is green; a month that is over with open topics waits (amber); this month is blue; the rest is still to come.
const lookOf = (m) => (m.total > 0 && m.done === m.total ? 'done' : m.late > 0 ? 'open' : m.when === 'now' ? 'now' : 'later');

// The school year at a glance, one box per month: how many of its topics are taught. A tap opens the month.
export default function YearMonths({ months, month, onPick }) {
  const { t } = useTranslation();
  const looks = new Set(months.map(lookOf));
  return (
    <div>
      <Months role="group" aria-label={t('syllabus.year')}>
        {months.map((m) => (
          <button
            key={m.month}
            type="button"
            data-look={lookOf(m)}
            aria-pressed={m.month === month}
            aria-current={m.when === 'now' ? 'date' : undefined}
            onClick={() => onPick(m.month)}
          >
            <span style={visuallyHidden}>{`${monthName(m.month)}: ${m.total ? t('syllabus.monthText', m) : t('syllabus.nothing')}`}</span>
            <span aria-hidden>{monthShort(m.month)}</span>
            <small aria-hidden>{m.total ? `${m.done}/${m.total}` : '–'}</small>
          </button>
        ))}
      </Months>
      <CalendarLegend
        items={[looks.has('done') && ['P', '', t('syllabus.allTaught')], looks.has('open') && ['missing', '', t('syllabus.stillOpen')]].filter(Boolean)}
      />
    </div>
  );
}
