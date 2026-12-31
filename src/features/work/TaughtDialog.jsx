import { useState } from 'react';
import { Button, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { useNotify } from '../../shared/hooks/useNotify';
import { todayISO } from '../../shared/utils/format';
import { isStaff } from '../../shared/utils/permissions';
import { I } from '../../theme/icons';
import { AddPhotos, MOST, useNewPhotos } from './Photos';

export const CHANGED = ['/syllabus', '/today', '/dashboard', '/my-work', '/teacher-work'];

// "This is done": the photos of the activity, for which classes, when, and what the children did.
//   items: the classes in which it is still open [{ id, sectionName }]; chosen: those that are ticked at first.
export default function TaughtDialog({ content, items, chosen, onClose }) {
  const { t } = useTranslation();
  const { role } = useAuth();
  const notify = useNotify();
  const staff = isStaff(role);
  const teachers = useGet(staff ? '/users' : null, { role: 'teacher', status: 'active' });
  const photos = useNewPhotos();
  const [ids, setIds] = useState(() => chosen.map((x) => x.id));
  const [form, setForm] = useState({ date: todayISO(), teacherId: '', note: '' });
  const [wrong, setWrong] = useState(false);
  const save = useSend((body) => api.post('/syllabus/taught', body), { invalidate: CHANGED });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const toggle = (id) => setIds((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]));
  const cancel = () => {
    photos.drop();
    onClose();
  };
  const submit = async () => {
    // A principal who fills in for somebody may not have a photo.
    if (!staff && !photos.ids.length) return setWrong(true);
    try {
      await save.mutateAsync({
        topicIds: ids,
        photoIds: photos.ids,
        note: form.note.trim() || null,
        date: form.date || undefined, // an emptied date box means today, as on the server
        teacherId: form.teacherId || undefined,
      });
      notify.success(t('work.saved'));
      return onClose();
    } catch (err) {
      return notify.error(err);
    }
  };
  return (
    <AppDialog onClose={cancel} unsaved={photos.items.length > 0 || Boolean(form.note)} fullWidth maxWidth="sm" aria-labelledby="taught-title">
      <DialogTitle id="taught-title">{t('work.doneTitle')}</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2.5 }}>
          <Typography sx={{ fontWeight: 700, fontSize: '1.15rem', overflowWrap: 'anywhere' }}>{content}</Typography>
          {items.length > 1 && (
            <Stack direction="row" role="group" aria-label={t('work.forClasses')} sx={{ gap: 1, flexWrap: 'wrap' }}>
              {items.map((x) => {
                const on = ids.includes(x.id);
                return (
                  <Button
                    key={x.id}
                    role="checkbox"
                    aria-checked={on}
                    variant={on ? 'contained' : 'tonal'}
                    startIcon={on ? <I.tick /> : undefined}
                    onClick={() => toggle(x.id)}
                    sx={{ minHeight: 44 }}
                  >
                    {x.sectionName}
                  </Button>
                );
              })}
            </Stack>
          )}
          <AddPhotos photos={photos} room={MOST} name={content} wrong={wrong && !photos.ids.length} />
          <TextField
            label={t('work.note')}
            placeholder={t('work.notePlaceholder')}
            value={form.note}
            onChange={set('note')}
            multiline
            minRows={2}
            slotProps={{ htmlInput: { maxLength: 1000 } }}
          />
          <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap' }}>
            <TextField
              type="date"
              label={t('syllabus.taughtOn')}
              value={form.date}
              onChange={set('date')}
              sx={{ flex: '1 1 150px' }}
              slotProps={{ htmlInput: { max: todayISO() }, inputLabel: { shrink: true } }}
            />
            {staff && (
              <TextField
                select
                label={t('syllabus.teacher')}
                value={form.teacherId}
                onChange={set('teacherId')}
                sx={{ flex: '1 1 150px' }}
                slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
              >
                <MenuItem value="">{t('syllabus.me')}</MenuItem>
                {(teachers.data?.data || []).map((u) => (
                  <MenuItem key={u.id} value={u.id}>
                    {u.name}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <DialogCancel />
        <Button variant="contained" startIcon={<I.tick />} onClick={submit} disabled={!ids.length || photos.busy || photos.failed || save.isPending}>
          {photos.busy ? t('work.sending') : save.isPending ? t('common.saving') : t('work.markDone')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}
