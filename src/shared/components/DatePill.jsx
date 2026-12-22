import { Box } from '@mui/material';
import { alpha } from '@mui/material/styles';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useIcons } from '../../theme/LookContext';
import { todayISO } from '../utils/format';

// The date of a page as one small button that opens the phone's own calendar. Another day than today is coloured, so
// that nobody fills in yesterday's sheet by mistake.
export default function DatePill({ value, onChange, max }) {
  const { t } = useTranslation();
  const I = useIcons();
  const other = value !== todayISO();
  const open = (e) => {
    try {
      e.currentTarget.showPicker?.();
    } catch {
      /* the browser opens it by itself, or the date is typed */
    }
  };
  return (
    <Box
      sx={(th) => ({
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: 0.75,
        flexShrink: 0,
        minHeight: 44,
        px: 1.5,
        border: th.look?.surface === 'bold' ? 2 : 1,
        borderColor: other ? 'warning.main' : 'divider',
        borderRadius: `${Math.min(th.look?.buttonRadius ?? 22, 22)}px`,
        bgcolor: 'background.paper',
        backgroundImage: other ? `linear-gradient(${alpha(th.palette.warning.main, 0.1)}, ${alpha(th.palette.warning.main, 0.1)})` : 'none',
        color: other ? 'warning.main' : 'text.primary',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        '&:focus-within': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      })}
    >
      <I.date fontSize="small" />
      <span aria-hidden>{dayjs(value).format('DD MMM')}</span>
      <Box
        component="input"
        type="date"
        aria-label={t('common.date')}
        value={value}
        max={max}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        onClick={open}
        sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', m: 0, p: 0, border: 0, opacity: 0, cursor: 'pointer', font: 'inherit' }}
      />
    </Box>
  );
}
