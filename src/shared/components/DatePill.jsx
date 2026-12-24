import { ButtonBase } from '@mui/material';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { I } from '../../theme/icons';
import { press } from '../../theme/theme';
import { todayISO } from '../utils/format';

// The date of a page as one small button that opens a calendar. Another day than today is coloured, so that nobody fills
// in yesterday's sheet by mistake.
export default function DatePill({ value, onClick }) {
  const { t } = useTranslation();
  const other = value !== todayISO();
  return (
    <ButtonBase
      aria-haspopup="dialog"
      aria-label={`${t('common.date')}: ${dayjs(value).format('D MMMM')}`}
      onClick={onClick}
      sx={(th) => ({
        gap: 0.75,
        flexShrink: 0,
        minHeight: 44,
        px: 2,
        font: 'inherit',
        ...press(22),
        ...(th.md.strong && { boxShadow: 'inset 0 0 0 2px currentColor' }),
        bgcolor: other ? 'warning.light' : 'secondary.light',
        color: other ? 'warning.dark' : 'secondary.dark',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        '&:focus-visible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      })}
    >
      <I.date fontSize="small" />
      {dayjs(value).format('D MMM')}
    </ButtonBase>
  );
}
