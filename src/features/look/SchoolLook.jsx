import { useEffect, useRef } from 'react';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { api } from '../../api/client';
import { useSend } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { BottomBar } from '../../shared/components/pieces';
import { useAction } from '../../shared/hooks/useNotify';
import { sameLook } from '../../theme/look';
import { useLook } from '../../theme/LookContext';
import LookEditor from './LookEditor';

// School settings → Colours: tapping changes this screen only, "Use for the whole school" everybody's.
export default function SchoolLook({ school }) {
  const { t } = useTranslation();
  const run = useAction();
  const { me, refreshMe } = useAuth();
  const { look, setLook } = useLook();
  const save = useSend((next) => api.patch('/school', { look: next }), { invalidate: ['/school'] });
  const own = me.look;
  const trying = !sameLook(look, school.look);
  // This page shows the school's colours, also to a principal with own ones; leaving it goes back to what was there.
  const before = useRef(own ?? school.look);
  useEffect(() => {
    before.current = own ?? school.look;
  }, [own, school.look]);
  const { color, tone, strong } = school.look;
  useEffect(() => void setLook({ color, tone, strong }, { persist: false }), [setLook, color, tone, strong]);
  useEffect(() => () => void setLook(before.current), [setLook]);

  const use = async () => {
    if (await run(() => save.mutateAsync(look), t('look.saved'))) {
      before.current = own ?? look;
      await refreshMe();
      setLook(look, { persist: false }); // not the own one, which the profile brought back
    }
  };

  return (
    <Stack sx={{ gap: 2.5 }}>
      <Typography sx={{ color: 'text.secondary' }}>{t('look.help')}</Typography>
      {own && (
        <Alert
          severity="info"
          action={
            <Button component={RouterLink} to="/me/look" color="inherit" variant="tonal" size="small">
              {t('look.mine')}
            </Button>
          }
        >
          {t('look.youHaveOwn')}
        </Alert>
      )}
      <LookEditor look={look} logoUrl={school.logoUrl} onChange={(next, at) => setLook(next, { persist: false, at })} />
      {trying && (
        <BottomBar>
          <Button onClick={() => setLook(school.look, { persist: false })}>{t('common.cancel')}</Button>
          <Button variant="contained" size="large" onClick={use} disabled={save.isPending} sx={{ flex: 1 }}>
            {t('look.use')}
          </Button>
        </BottomBar>
      )}
    </Stack>
  );
}
