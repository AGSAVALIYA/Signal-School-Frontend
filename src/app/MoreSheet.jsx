import { Box, Drawer, IconButton, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { I } from '../theme/icons';
import { Row, Rows } from '../shared/components/pieces';
import { isActive } from './nav';

// "More" on phones: every other screen on one list, two taps at most. Each row says what is inside; what is about oneself
// stands apart, at the end.
export default function MoreSheet({ open, onClose, items, pathname }) {
  const { t } = useTranslation();
  const groups = [items.filter((n) => n.key !== 'me'), items.filter((n) => n.key === 'me')];
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          'aria-labelledby': 'more-title',
          sx: { bgcolor: 'background.default', borderRadius: '32px 32px 0 0', maxHeight: '90vh', pb: 'calc(16px + env(safe-area-inset-bottom, 0px))' },
        },
      }}
    >
      <Box aria-hidden sx={{ width: 40, height: 5, borderRadius: 3, bgcolor: 'text.secondary', opacity: 0.5, mx: 'auto', mt: 1.25, flexShrink: 0 }} />
      <Stack direction="row" sx={{ alignItems: 'center', pl: 3, pr: 1.5, py: 0.75 }}>
        <Typography id="more-title" variant="h2" sx={{ flex: 1, fontSize: '1.7rem' }}>
          {t('nav.more')}
        </Typography>
        <IconButton aria-label={t('common.close')} onClick={onClose}>
          <I.close />
        </IconButton>
      </Stack>
      <Box component="nav" aria-label={t('nav.more')} sx={{ px: 2, display: 'grid', gap: 1.5 }}>
        {groups.map(
          (list) =>
            list.length > 0 && (
              <Rows
                key={list[0].key}
                sx={{
                  '& .main b': { fontWeight: 700 },
                  // Every other sign in the companion colour, so that one finds a row again by its colour.
                  '& .row:nth-of-type(even) .icon': { bgcolor: 'tertiary.light', color: 'tertiary.dark' },
                  '& [aria-current]': { bgcolor: 'primary.light' },
                  '& .row[aria-current] .icon': { bgcolor: 'primary.main', color: 'primary.contrastText' },
                }}
              >
                {list.map((n) => (
                  <Row
                    key={n.to}
                    to={n.to}
                    icon={n.icon}
                    title={t(`nav.${n.key}`)}
                    detail={t(`nav.hints.${n.key}`)}
                    onClick={onClose}
                    aria-current={isActive(pathname, n.to) ? 'page' : undefined}
                  />
                ))}
              </Rows>
            ),
        )}
      </Box>
    </Drawer>
  );
}
