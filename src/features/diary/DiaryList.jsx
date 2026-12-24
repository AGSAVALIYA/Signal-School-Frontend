import { useState } from 'react';
import { Box, Button, ButtonBase, DialogActions, IconButton, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGetPages, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { isStaff } from '../../shared/utils/permissions';
import AppDialog from '../../shared/components/AppDialog';
import { DayWord, EmptyState, Query, ShowMore } from '../../shared/components/ui';
import { Block, Blocks } from '../../shared/components/pieces';
import { useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { dayIn, fmtDate, todayISO } from '../../shared/utils/format';
import NoteDialog from './NoteDialog';
import { I } from '../../theme/icons';

// The diary mixes notes about the child with notes for the whole class; both are numbered from 1.
const keyOf = (e) => `${e.kind}-${e.id}`;
const select = ({ pages }) => ({
  data: [...new Map(pages.flatMap((p) => p.data).map((e) => [keyOf(e), e])).values()],
  meta: pages.at(-1).meta,
});

export default function DiaryList({ studentId, canWrite: allowed }) {
  const { t } = useTranslation();
  const { me, role } = useAuth();
  const { readOnly, selected } = useYear();
  const day = dayIn(selected); // today, unless an old year is open
  const run = useAction();
  const confirm = useConfirm();
  const [writing, setWriting] = useState(null); // the date of the note that is open
  const [photo, setPhoto] = useState(null);
  const q = useGetPages(`/diary/students/${studentId}`, undefined, { select });
  const save = useSend((fd) => api.put(`/diary/students/${studentId}/${writing}`, fd), { invalidate: ['/diary'] });
  const remove = useSend(({ kind, id }) => api.delete(`/diary/entries/${kind}/${id}`), { invalidate: ['/diary'] });
  const canWrite = allowed && day <= todayISO();
  const mine = (e) => e.kind === 'student' && e.createdBy === me.id;
  const written = q.data?.data.find((e) => mine(e) && e.date === writing);
  const askRemove = async (e) =>
    (await confirm({
      title: t('diary.deleteConfirm'),
      text: e.kind === 'class' ? t('diary.deleteClassText') : undefined,
      danger: true,
      confirmLabel: t('common.delete'),
    })) && run(() => remove.mutateAsync(e));

  return (
    <Stack sx={{ gap: 2, maxWidth: 720 }}>
      {canWrite && (
        <Button startIcon={<I.add />} variant="tonal" onClick={() => setWriting(day)} sx={{ alignSelf: 'flex-start' }}>
          {t('diary.addStudentNote')}
        </Button>
      )}
      <Query q={q}>
        {({ data }) =>
          data.length ? (
            <Blocks>
              {data.map((e) => (
                <Block as="article" key={keyOf(e)}>
                  <Stack direction="row" sx={{ alignItems: 'center', minHeight: 44 }}>
                    <Typography sx={{ flex: 1 }}>
                      <b>{fmtDate(e.date)}</b>
                      {e.kind === 'class' && `, ${t('diary.classLabel')}`}
                      {e.attendance && (
                        <>
                          {', '}
                          <DayWord status={e.attendance} />
                        </>
                      )}
                    </Typography>
                    {canWrite && mine(e) && (
                      <IconButton color="primary" aria-label={`${t('common.edit')}: ${fmtDate(e.date)}`} onClick={() => setWriting(e.date)}>
                        <I.edit />
                      </IconButton>
                    )}
                    {!readOnly && (e.createdBy === me.id || isStaff(role)) && (
                      <IconButton aria-label={`${t('common.delete')}: ${fmtDate(e.date)}`} onClick={() => askRemove(e)}>
                        <I.delete />
                      </IconButton>
                    )}
                  </Stack>
                  {e.note && <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{e.note}</Typography>}
                  {e.photoUrl && (
                    <ButtonBase aria-label={t('diary.openPhoto')} onClick={() => setPhoto(e.photoUrl)} sx={{ mt: 1, borderRadius: '16px', maxWidth: '100%' }}>
                      <Box
                        component="img"
                        src={e.photoUrl}
                        alt=""
                        loading="lazy"
                        sx={{ height: 160, maxWidth: '100%', objectFit: 'cover', borderRadius: '16px' }}
                      />
                    </ButtonBase>
                  )}
                  <Typography sx={{ color: 'text.secondary', fontSize: '0.92rem', mt: 0.5 }}>
                    {[e.subjects?.join(', '), e.author && t('diary.byAuthor', { name: e.author })].filter(Boolean).join(', ')}
                  </Typography>
                </Block>
              ))}
              <ShowMore q={q} />
            </Blocks>
          ) : (
            <EmptyState icon="note" title={t('diary.empty')} />
          )
        }
      </Query>
      {writing !== null && (
        <NoteDialog
          title={t(written ? 'diary.editNote' : 'diary.addStudentNote')}
          label={t('diary.notePlaceholderChild')}
          date={writing}
          onDate={setWriting}
          entry={written}
          onClose={() => setWriting(null)}
          onSubmit={(fd) => run(() => save.mutateAsync(fd), t('diary.saved'))}
        />
      )}
      {photo && (
        <AppDialog onClose={() => setPhoto(null)} maxWidth="md" aria-label={t('diary.openPhoto')}>
          <Box component="img" src={photo} alt="" sx={{ width: '100%', maxHeight: '75vh', objectFit: 'contain' }} />
          <DialogActions>
            <Button onClick={() => setPhoto(null)}>{t('common.close')}</Button>
          </DialogActions>
        </AppDialog>
      )}
    </Stack>
  );
}
