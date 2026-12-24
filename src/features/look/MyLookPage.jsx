import { useRef } from 'react';
import { Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import Segments from '../../shared/components/Segments';
import { PageHeader } from '../../shared/components/ui';
import { useNotify } from '../../shared/hooks/useNotify';
import { useLook } from '../../theme/LookContext';
import LookEditor, { LookSample } from './LookEditor';

// Me → My colours: only for the person who chooses them, so every tap counts at once, like the language and the letters.
export default function MyLookPage() {
  const { t } = useTranslation();
  const { me, school, applyMe } = useAuth();
  const { look, setLook } = useLook();
  const notify = useNotify();
  const queue = useRef(Promise.resolve());
  const wanted = useRef(null);

  // The taps are saved one after the other, and only the last one of several.
  const save = (next) => {
    wanted.current = { next };
    queue.current = queue.current.then(async () => {
      const mine = wanted.current;
      if (!mine) return;
      wanted.current = null;
      try {
        const { data } = await api.patch('/me', { look: mine.next });
        if (!wanted.current) applyMe(data);
      } catch (err) {
        if (!wanted.current) {
          setLook(me.look ?? school.look);
          notify.error(err);
        }
      }
    });
  };
  const change = (next, at) => {
    setLook(next, { at });
    save(next);
  };

  return (
    <>
      <PageHeader back title={t('look.mine')} />
      <Stack sx={{ gap: 3 }}>
        <Segments
          kind="choice"
          aria-label={t('look.mine')}
          value={me.look ? 'own' : 'school'}
          onChange={(v) => (v === 'own' ? change(look) : (setLook(school.look), save(null)))}
          items={[
            { value: 'school', label: t('look.asSchool') },
            { value: 'own', label: t('look.own') },
          ]}
        />
        {me.look ? <LookEditor look={look} onChange={change} /> : <LookSample sx={{ maxWidth: 420 }} />}
      </Stack>
    </>
  );
}
