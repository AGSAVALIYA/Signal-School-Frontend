import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useIcons } from '../../theme/LookContext';

// The big save button of a screen. After a save it turns into a green tick for a moment (`saved` holds the words), at the
// very place where the person is looking. `tone` 'warning': kept on this phone only, for now.
export default function SaveButton({ saving, saved, tone = 'success', children, sx, ...props }) {
  const { t } = useTranslation();
  const I = useIcons();
  const look = { minHeight: 56, fontSize: '1.1rem', width: '100%', ...sx };
  if (saved)
    return (
      <Box
        role="status"
        sx={(th) => ({
          ...look,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1,
          px: 2,
          textAlign: 'center',
          lineHeight: 1.3,
          fontWeight: 700,
          color: th.palette[tone].contrastText,
          bgcolor: th.palette[tone].main,
          borderRadius: `${Math.min(th.look?.buttonRadius ?? 28, 28)}px`,
        })}
      >
        <I.tick className="tick" />
        {saved}
      </Box>
    );
  return (
    <Button
      variant="contained"
      size="large"
      disabled={saving}
      {...props}
      sx={{ ...look, '&.Mui-disabled': { bgcolor: 'background.paper', color: 'text.secondary' } }}
    >
      {saving ? t('common.saving') : children}
    </Button>
  );
}
