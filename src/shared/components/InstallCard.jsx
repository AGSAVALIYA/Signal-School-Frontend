import { useState } from 'react';
import { Button, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { I } from '../../theme/icons';
import { Badge, Hero } from './cards';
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
  return (
    <Hero
      component="aside"
      tone="tertiary"
      title={t('install.title')}
      titleSize="1.35rem"
      note={t(way === 'button' ? 'install.text' : `install.${way}`)}
      badge={<Badge icon={way === 'share' ? 'share' : 'install'} tone="tertiary" shape="clover" size="4.6rem" />}
    >
      {(way === 'button' || dismissible) && (
        <Stack direction="row" sx={{ gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {dismissible && <Button onClick={notNow}>{t('install.later')}</Button>}
          {way === 'button' && (
            <Button variant="tonal" startIcon={<I.install />} onClick={install}>
              {t('install.button')}
            </Button>
          )}
        </Stack>
      )}
    </Hero>
  );
}
