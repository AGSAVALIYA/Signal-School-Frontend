import { useEffect, useRef } from 'react';
import { Alert, Button, Snackbar } from '@mui/material';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useTranslation } from 'react-i18next';
import { isBusy } from '../shared/hooks/useUnsaved';

const JUST_OPENED = 4000;
const AWAY = 5 * 60 * 1000; // shorter absences may be the camera or a call, in the middle of something
const LOOK = 60 * 60 * 1000;

// New versions reach everybody by themselves (there is no app store that would do it). The app looks for one every hour
// and when someone comes back to it. It changes over when nobody is in the middle of something: right after opening, or
// on coming back after a while. In between it asks, and it never reloads over unsaved work or an open dialog.
export default function UpdatePrompt() {
  const { t } = useTranslation();
  const worker = useRef(null);
  const opened = useRef(0);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_, registration) => (worker.current = registration) });

  useEffect(() => {
    opened.current ||= Date.now();
    if (needRefresh && Date.now() - opened.current < JUST_OPENED && !isBusy()) updateServiceWorker(true);
  }, [needRefresh, updateServiceWorker]);

  useEffect(() => {
    let left = Date.now();
    const look = () => worker.current?.update().catch(() => {}); // no internet: next time
    const seen = () => {
      if (document.hidden) left = Date.now();
      else if (Date.now() - left < AWAY) return;
      else if (!needRefresh) look();
      else if (!isBusy()) updateServiceWorker(true);
    };
    const timer = setInterval(look, LOOK);
    document.addEventListener('visibilitychange', seen);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', seen);
    };
  }, [needRefresh, updateServiceWorker]);

  return (
    <Snackbar
      open={needRefresh}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      sx={{ bottom: { xs: 'calc(84px + env(safe-area-inset-bottom, 0px))', md: 24 } }}
    >
      <Alert
        severity="info"
        action={
          <>
            <Button color="inherit" onClick={() => setNeedRefresh(false)}>
              {t('common.later')}
            </Button>
            <Button color="inherit" onClick={() => updateServiceWorker(true)}>
              {t('common.update')}
            </Button>
          </>
        }
      >
        {t('common.newVersion')}
      </Alert>
    </Snackbar>
  );
}
