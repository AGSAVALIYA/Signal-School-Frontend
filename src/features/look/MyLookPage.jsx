import { useRef, useState } from 'react';
import { Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { session } from '../../api/session';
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
  const [mine, setMine] = useState(me.look); // answers the tap at once; the profile follows
  const queue = useRef(Promise.resolve());
  const wanted = useRef(null);
  const saved = useRef(me); // the profile as the server has it

  // The taps are saved one after the other, and only the last one of several.
  const save = (next) => {
    setMine(next);
    wanted.current = { next };
    queue.current = queue.current.then(async () => {
      const turn = wanted.current;
      if (!turn || session.get().userId !== me.id) return;
      wanted.current = null;
      try {
        saved.current = (await api.patch('/me', { look: turn.next })).data;
        if (wanted.current) return;
        applyMe(saved.current);
        api.get('/me').catch(() => {}); // the copy that is used when the app starts without internet gets it too
      } catch (err) {
        if (wanted.current || session.get().userId !== me.id) return;
        setMine(saved.current.look);
        applyMe(saved.current);
        notify.error(err);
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
          data-find="own-colours"
          kind="choice"
          aria-label={t('look.mine')}
          value={mine ? 'own' : 'school'}
          onChange={(v) => (v === 'own' ? change(look) : (setLook(school.look), save(null)))}
          items={[
            { value: 'school', label: t('look.asSchool') },
            { value: 'own', label: t('look.own') },
          ]}
        />
        {mine ? <LookEditor look={look} onChange={change} /> : <LookSample sx={{ maxWidth: 420 }} />}
      </Stack>
    </>
  );
}
