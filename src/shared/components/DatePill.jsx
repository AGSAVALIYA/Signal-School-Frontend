import { ButtonBase } from '@mui/material';
import { alpha } from '@mui/material/styles';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useIcons } from '../../theme/LookContext';
import { todayISO } from '../utils/format';

// The date of a page as one small button that opens a calendar. Another day than today is coloured, so that nobody fills
// in yesterday's sheet by mistake.
export default function DatePill({ value, onClick }) {
  const { t } = useTranslation();
  const I = useIcons();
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
        px: 1.5,
        font: 'inherit',
        border: th.look?.bold ? 2 : 1,
        borderColor: other ? 'warning.main' : 'divider',
        borderRadius: `${Math.min(th.look?.buttonRadius ?? 22, 22)}px`,
        bgcolor: 'background.paper',
        backgroundImage: other ? `linear-gradient(${alpha(th.palette.warning.main, 0.1)}, ${alpha(th.palette.warning.main, 0.1)})` : 'none',
        color: other ? 'warning.main' : 'text.primary',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      })}
    >
      <I.date fontSize="small" />
      {dayjs(value).format('D MMM')}
    </ButtonBase>
  );
}
