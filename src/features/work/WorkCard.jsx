import { Box, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { fmtDate } from '../../shared/utils/format';
import Photos from './Photos';

// One activity in a list: what, for whom, when, the teacher's words and the photos. `children`: what the school thinks of it.
export default function WorkCard({ work: w, action, children }) {
  const { t } = useTranslation();
  return (
    <Box
      component="article"
      aria-label={w.content}
      sx={{ bgcolor: 'background.paper', borderRadius: '24px', p: { xs: 2, sm: 2.5 }, opacity: w.withdrawn ? 0.75 : 1 }}
    >
      <Stack sx={{ gap: 1.5 }}>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'flex-start' }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="h3" sx={{ fontWeight: 700, fontSize: '1.1rem', lineHeight: 1.3, overflowWrap: 'anywhere' }}>
              {w.content}
            </Typography>
            <Typography sx={{ color: 'text.secondary' }}>{[fmtDate(w.taughtOn), w.subjectName, ...w.classNames].join(', ')}</Typography>
          </Box>
          {action}
        </Stack>
        {w.withdrawn && <Typography sx={{ fontWeight: 600, color: 'warning.dark' }}>{t('work.withdrawn')}</Typography>}
        {w.note && <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{w.note}</Typography>}
        {w.photos.length ? (
          <Photos photos={w.photos} name={w.content} />
        ) : (
          <Typography sx={{ color: 'warning.dark', fontWeight: 600 }}>{t('work.noPhoto')}</Typography>
        )}
        {children}
      </Stack>
    </Box>
  );
}
