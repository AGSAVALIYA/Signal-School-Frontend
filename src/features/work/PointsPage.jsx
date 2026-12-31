import { useState } from 'react';
import { Button, IconButton, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import SaveButton from '../../shared/components/SaveButton';
import { Block, Blocks, BottomBar, Section } from '../../shared/components/pieces';
import { PageHeader, Query } from '../../shared/components/ui';
import useDraft from '../../shared/hooks/useDraft';
import useJustNow from '../../shared/hooks/useJustNow';
import { useAction } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { I } from '../../theme/icons';
import { pointName, problemOf, toBody } from './points';

const MOST = 20;

function Editor({ data }) {
  const { t } = useTranslation();
  const run = useAction();
  const [list, setList, { touched, commit }] = useDraft(data, (points) => points.map((p) => ({ ...p, text: pointName(t, p) })));
  const [made, setMade] = useState(0);
  const [just, sayJust] = useJustNow();
  const [checked, setChecked] = useState(false); // problems are shown after the first try to save
  const save = useSend((points) => api.put('/teacher-work/points', { points }), { invalidate: ['/teacher-work'] });
  useUnsaved(touched);
  const here = list.filter((p) => !p.removed);
  const gone = list.filter((p) => p.removed);
  const problem = checked ? problemOf(here) : null;
  const change = (key, patch) => setList((l) => l.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  const move = (i, d) => {
    const next = [...here];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setList([...next, ...gone]);
  };
  const add = () => {
    setMade((n) => n + 1);
    setList([...here, { key: `new${made}`, isNew: true, name: null, text: '' }, ...gone]);
  };
  // One that nobody has saved yet is simply gone.
  const remove = (p) => setList([...here.filter((x) => x.key !== p.key), ...gone, ...(p.isNew ? [] : [{ ...p, removed: true }])]);
  const submit = async () => {
    setChecked(true);
    if (problemOf(here)) return;
    if (await run(() => save.mutateAsync(toBody(t, here)))) {
      commit(list);
      setChecked(false);
      sayJust(t('common.saved'));
    }
  };
  return (
    <Stack sx={{ gap: 3, maxWidth: 820 }}>
      <Typography sx={{ color: 'text.secondary' }}>{t('work.pointsHelp')}</Typography>
      <Stack sx={{ gap: 1.5 }}>
        <Blocks>
          {here.map((p, i) => (
            <Block key={p.key} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, py: 1.25, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
              <TextField
                value={p.text}
                autoFocus={p.isNew && !p.text}
                multiline
                placeholder={t('work.pointName')}
                error={
                  Boolean(problem) &&
                  (problem === 'REQUIRED' ? !p.text.trim() : here.some((x) => x !== p && x.text.trim().toLowerCase() === p.text.trim().toLowerCase()))
                }
                onChange={(e) => change(p.key, { text: e.target.value.replace(/\n/g, ' ') })}
                slotProps={{ htmlInput: { 'aria-label': `${t('work.pointName')} ${i + 1}`, maxLength: 120 } }}
                sx={{ flex: { xs: '1 1 100%', sm: 1 } }}
              />
              <Stack direction="row" sx={{ ml: 'auto', flexShrink: 0 }}>
                <IconButton aria-label={`${t('common.moveUp')}: ${p.text}`} disabled={!i} onClick={() => move(i, -1)}>
                  <I.up />
                </IconButton>
                <IconButton aria-label={`${t('common.moveDown')}: ${p.text}`} disabled={i === here.length - 1} onClick={() => move(i, 1)}>
                  <I.down />
                </IconButton>
                <IconButton aria-label={`${t('work.removePoint')}: ${p.text}`} disabled={here.length === 1} onClick={() => remove(p)}>
                  <I.delete />
                </IconButton>
              </Stack>
            </Block>
          ))}
        </Blocks>
        {problem && (
          <Typography role="alert" sx={{ color: 'error.main', fontWeight: 600 }}>
            {t(problem === 'REQUIRED' ? 'work.pointEmpty' : 'work.pointTwice')}
          </Typography>
        )}
        <Button variant="tonal" startIcon={<I.add />} onClick={add} disabled={here.length >= MOST} sx={{ alignSelf: 'flex-start' }}>
          {t('work.addPoint')}
        </Button>
      </Stack>
      {gone.length > 0 && (
        <Section title={t('work.removedPoints')} note={t('work.removedPointsNote')}>
          <Blocks>
            {gone.map((p) => (
              <Block key={p.key} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1 }}>
                <Typography sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{p.text}</Typography>
                <Button
                  aria-label={`${t('work.bringBack')}: ${p.text}`}
                  disabled={here.length >= MOST}
                  onClick={() => setList([...here, { ...p, removed: false }, ...gone.filter((x) => x.key !== p.key)])}
                  sx={{ flexShrink: 0 }}
                >
                  {t('work.bringBack')}
                </Button>
              </Block>
            ))}
          </Blocks>
        </Section>
      )}
      <BottomBar>
        <SaveButton
          saving={save.isPending}
          saved={!touched && just}
          disabled={!touched || save.isPending}
          onClick={submit}
          sx={{ width: { xs: '100%', sm: 280 } }}
        >
          {t('common.save')}
        </SaveButton>
      </BottomBar>
    </Stack>
  );
}

// Which points a month of a teacher is judged on: the same in all schools of the trust.
export default function PointsPage() {
  const { t } = useTranslation();
  const q = useGet('/teacher-work/points');
  return (
    <>
      <PageHeader back="/teacher-work" title={t('work.pointsTitle')} />
      <Query q={q}>{({ data }) => <Editor data={data} />}</Query>
    </>
  );
}
