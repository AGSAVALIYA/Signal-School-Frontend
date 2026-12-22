import { useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useIcons } from '../../theme/LookContext';
import useInstall, { install } from '../hooks/useInstall';

const KEY = 'ss.installLater';
const saidLater = () => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

// "Put Signal School on your phone". On the start page (`dismissible`) it can be sent away for good; the Me page keeps it.
export default function InstallCard({ dismissible = false }) {
  const { t } = useTranslation();
  const I = useIcons();
  const way = useInstall();
  const [later, setLater] = useState(() => dismissible && saidLater());
  // The start page says it only when it is certain that the app is not on this phone yet.
  if (!way || later || (dismissible && way === 'menu')) return null;
  const notNow = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* storage blocked: it shows again next time */
    }
    setLater(true);
  };
  const Icon = way === 'share' ? I.share : I.install;
  return (
    <Box component="aside" sx={{ py: 2, borderTop: 1, borderBottom: 1, borderColor: 'divider' }}>
      <Stack direction="row" sx={{ gap: 1.5, alignItems: 'flex-start' }}>
        <Icon color="primary" />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h3" component="h2">
            {t('install.title')}
          </Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.25 }}>{t(way === 'button' ? 'install.text' : `install.${way}`)}</Typography>
        </Box>
      </Stack>
      {(way === 'button' || dismissible) && (
        <Stack direction="row" sx={{ gap: 1, mt: 1.5, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {dismissible && <Button onClick={notNow}>{t('install.later')}</Button>}
          {way === 'button' && (
            <Button variant="outlined" startIcon={<I.install />} onClick={install}>
              {t('install.button')}
            </Button>
          )}
        </Stack>
      )}
    </Box>
  );
}
