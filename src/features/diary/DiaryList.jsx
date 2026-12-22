import { useState } from 'react';
import { Box, Button, ButtonBase, Card, CardContent, Chip, DialogActions, IconButton, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGetPages, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { isStaff } from '../../shared/utils/permissions';
import AppDialog from '../../shared/components/AppDialog';
import { EmptyState, Query, ShowMore, StatusChip } from '../../shared/components/ui';
import { useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { fmtDate, todayISO } from '../../shared/utils/format';
import NoteDialog from './NoteDialog';
import { useIcons } from '../../theme/LookContext';

// The diary mixes notes about the child with notes for the whole class; both are numbered from 1.
const keyOf = (e) => `${e.kind}-${e.id}`;
const select = ({ pages }) => ({
  data: [...new Map(pages.flatMap((p) => p.data).map((e) => [keyOf(e), e])).values()],
  meta: pages.at(-1).meta,
});

export default function DiaryList({ studentId, canWrite }) {
  const { t } = useTranslation();
  const I = useIcons();
  const { me, role } = useAuth();
  const { readOnly } = useYear();
  const run = useAction();
  const confirm = useConfirm();
  const [writing, setWriting] = useState(null); // the date of the note that is open
  const [photo, setPhoto] = useState(null);
  const q = useGetPages(`/diary/students/${studentId}`, undefined, { select });
  const save = useSend((fd) => api.put(`/diary/students/${studentId}/${writing}`, fd), { invalidate: ['/diary'] });
  const remove = useSend(({ kind, id }) => api.delete(`/diary/entries/${kind}/${id}`), { invalidate: ['/diary'] });
  const mine = (e) => e.kind === 'student' && e.createdBy === me.id;
  const askRemove = async (e) =>
    (await confirm({
      title: t('diary.deleteConfirm'),
      text: e.kind === 'class' ? t('diary.deleteClassText') : undefined,
      danger: true,
      confirmLabel: t('common.delete'),
    })) && run(() => remove.mutateAsync(e));

  return (
    <Stack sx={{ gap: 2 }}>
      {canWrite && (
        <Button startIcon={<I.add />} variant="outlined" onClick={() => setWriting(todayISO())} sx={{ alignSelf: 'flex-start' }}>
          {t('diary.addStudentNote')}
        </Button>
      )}
      <Query q={q}>
        {({ data }) =>
          data.length ? (
            <>
              {data.map((e) => (
                <Card key={keyOf(e)}>
                  <CardContent>
                    <Stack direction="row" sx={{ alignItems: 'flex-start', minHeight: 44 }}>
                      <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap', flex: 1, minHeight: 44 }}>
                        <Typography sx={{ fontWeight: 700 }}>{fmtDate(e.date)}</Typography>
                        {e.kind === 'class' && <Chip size="small" label={t('diary.classLabel')} />}
                        {e.attendance && <StatusChip status={e.attendance} />}
                      </Stack>
                      {canWrite && mine(e) && (
                        <IconButton aria-label={`${t('common.edit')}: ${fmtDate(e.date)}`} onClick={() => setWriting(e.date)}>
                          <I.edit />
                        </IconButton>
                      )}
                      {!readOnly && (e.createdBy === me.id || isStaff(role)) && (
                        <IconButton aria-label={`${t('common.delete')}: ${fmtDate(e.date)}`} onClick={() => askRemove(e)}>
                          <I.delete />
                        </IconButton>
                      )}
                    </Stack>
                    {e.note && <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', mt: 1 }}>{e.note}</Typography>}
                    {e.photoUrl && (
                      <ButtonBase aria-label={t('diary.openPhoto')} onClick={() => setPhoto(e.photoUrl)} sx={{ mt: 1, borderRadius: 1, maxWidth: '100%' }}>
                        <Box
                          component="img"
                          src={e.photoUrl}
                          alt=""
                          loading="lazy"
                          sx={{ height: 160, maxWidth: '100%', objectFit: 'cover', borderRadius: 1 }}
                        />
                      </ButtonBase>
                    )}
                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
                      {[e.subjects?.join(', '), e.author && t('diary.byAuthor', { name: e.author })].filter(Boolean).join(' · ')}
                    </Typography>
                  </CardContent>
                </Card>
              ))}
              <ShowMore q={q} />
            </>
          ) : (
            <EmptyState icon="note" title={t('diary.empty')} />
          )
        }
      </Query>
      {writing !== null && (
        <NoteDialog
          title={t('diary.addStudentNote')}
          label={t('diary.notePlaceholderChild')}
          date={writing}
          onDate={setWriting}
          entry={q.data?.data.find((e) => mine(e) && e.date === writing)}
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
