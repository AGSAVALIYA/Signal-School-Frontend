import { useState } from 'react';
import { Button, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import AppDialog from '../../shared/components/AppDialog';
import { Query } from '../../shared/components/ui';
import { useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { fmtDate } from '../../shared/utils/format';
import Photos, { AddPhotos, MOST, useNewPhotos } from './Photos';
import { CHANGED } from './TaughtDialog';

// One activity that is done: its photos and note, and for whoever did it (or the principal) more photos and another note.
function Work({ work, canChange }) {
  const { t } = useTranslation();
  const run = useAction();
  const photos = useNewPhotos();
  const [note, setNote] = useState(work.note ?? '');
  const save = useSend((body) => api.patch(`/syllabus/works/${work.id}`, body), { invalidate: CHANGED });
  const dirty = note.trim() !== (work.note ?? '') || photos.ids.length > 0;
  const room = MOST - work.photos.length;
  return (
    <Stack sx={{ gap: 1.75 }}>
      <Typography sx={{ color: 'text.secondary' }}>
        {[work.classNames.join(', '), t('syllabus.taughtOnBy', { date: fmtDate(work.taughtOn), name: work.teacherName || '–' })].filter(Boolean).join('. ')}
      </Typography>
      <Photos photos={work.photos} name={work.content} />
      {!work.photos.length && !canChange && <Typography>{t('work.noPhoto')}</Typography>}
      {canChange && room > 0 && <AddPhotos photos={photos} room={room} name={work.content} />}
      {canChange ? (
        <TextField
          label={t('work.note')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          multiline
          minRows={2}
          slotProps={{ htmlInput: { maxLength: 1000 } }}
        />
      ) : (
        work.note && <Typography sx={{ whiteSpace: 'pre-line' }}>{work.note}</Typography>
      )}
      {canChange && dirty && (
        <Button
          variant="contained"
          disabled={photos.busy || photos.failed || save.isPending}
          onClick={async () => (await run(() => save.mutateAsync({ note: note.trim() || null, photoIds: photos.ids }), t('common.saved'))) && photos.clear()}
          sx={{ alignSelf: 'flex-start' }}
        >
          {save.isPending ? t('common.saving') : t('common.save')}
        </Button>
      )}
    </Stack>
  );
}

const Loaded = ({ id, canChange }) => <Query q={useGet(`/syllabus/works/${id}`)}>{({ data }) => <Work work={data} canChange={canChange} />}</Query>;

// A topic that was marked as done: what shows it, and the way to take it back. `items`: its classes, all done.
export default function WorkDialog({ content, items, mayChange, canTakeBack = true, onClose }) {
  const { t } = useTranslation();
  const run = useAction();
  const confirm = useConfirm();
  const undo = useSend((topicIds) => api.post('/syllabus/not-taught', { topicIds }), { invalidate: CHANGED });
  const works = [...new Set(items.map((x) => x.workId).filter(Boolean))];
  const own = items.filter(mayChange);
  const takeBack = async () => {
    const ok = await confirm({ title: t('work.takeBackConfirm'), text: t('work.takeBackText'), danger: true, confirmLabel: t('work.takeBack') });
    if (ok && (await run(() => undo.mutateAsync(own.map((x) => x.id)), t('common.saved')))) onClose();
  };
  return (
    <AppDialog onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="work-title">
      <DialogTitle id="work-title" sx={{ overflowWrap: 'anywhere' }}>
        {content}
      </DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 3 }}>
          {works.map((id) => (
            <Loaded key={id} id={id} canChange={items.some((x) => x.workId === id && mayChange(x))} />
          ))}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2, flexWrap: 'wrap' }}>
        {canTakeBack && own.length > 0 && (
          <Button color="error" onClick={takeBack} disabled={undo.isPending} sx={{ mr: 'auto' }}>
            {t('work.takeBack')}
          </Button>
        )}
        <Button onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
    </AppDialog>
  );
}
