import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Shape } from './Shape';
import { I } from '../../theme/icons';

// The big save button of a screen. After a save it turns into a green tick for a moment (`saved` holds the words), at the
// very place where the person is looking. `tone` 'warning': kept on this phone only, for now.
export default function SaveButton({ saving, saved, tone = 'success', children, sx, ...props }) {
  const { t } = useTranslation();
  const size = { minHeight: 56, fontSize: '1.1rem', width: '100%', ...sx };
  if (saved)
    return (
      <Box
        role="status"
        className="saved"
        sx={{
          ...size,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1,
          px: 2,
          textAlign: 'center',
          lineHeight: 1.3,
          fontWeight: 700,
          color: `${tone}.contrastText`,
          bgcolor: `${tone}.main`,
          borderRadius: '28px',
        }}
      >
        <Box className="tick" sx={{ display: 'grid', placeItems: 'center', '& svg': { gridArea: '1 / 1' } }}>
          <Shape name="sun" size={36} />
          <I.tick sx={{ color: `${tone}.main`, fontSize: 22 }} />
        </Box>
        {saved}
      </Box>
    );
  return (
    <Button
      variant="contained"
      size="large"
      disabled={saving}
      {...props}
      sx={{ ...size, '&.Mui-disabled': { bgcolor: 'secondary.light', color: 'secondary.dark' } }}
    >
      {saving ? t('common.saving') : children}
    </Button>
  );
}
