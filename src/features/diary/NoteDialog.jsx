import { useState } from 'react';
import { Alert, Autocomplete, Box, Button, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { PhotoField } from '../../shared/components/PhotoPicker';
import { todayISO } from '../../shared/utils/format';

const short = (text) => (text.length > 80 ? `${text.slice(0, 80)}…` : text);

// Shared note form for a whole class or one student: date, text, subjects, one photo.
// Everybody has one note per day. `entry` is what this person already wrote for the date: it opens for changing, so
// saving a second note never wipes out the first one unseen.
export default function NoteDialog({ title, label, subjects = [], date, onDate, entry, loading, onSubmit, onClose }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(null); // null = nothing typed yet, show the saved note
  const [busy, setBusy] = useState(false);
  const saved = { note: entry?.note || '', picked: subjects.filter((s) => entry?.subjectIds?.includes(s.id)), photo: null, basedOn: entry?.id, noPhoto: null };
  const now = draft || saved;
  const edit = (patch) => setDraft((d) => ({ ...(d || saved), ...patch }));
  const replaces = Boolean(draft && entry && draft.basedOn !== entry.id);
  // The saved photo stays unless it is removed or another one is chosen.
  const oldPhoto = entry?.photoUrl && now.noPhoto !== entry.id && !now.photo ? entry.photoUrl : null;
  const wrongDate = !date ? 'REQUIRED' : date > todayISO() ? 'DATE_IN_FUTURE' : null;
  const empty = !now.note.trim() && !now.photo && !oldPhoto && !now.picked.length;

  const submit = async () => {
    const fd = new FormData();
    fd.append('note', now.note.trim());
    fd.append('subjectIds', JSON.stringify(now.picked.map((s) => s.id)));
    if (now.photo) fd.append('photo', now.photo, 'photo.jpg');
    else if (entry?.photoUrl && !oldPhoto) fd.append('removePhoto', 'true');
    setBusy(true);
    const ok = await onSubmit(fd);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <AppDialog onClose={onClose} unsaved={Boolean(draft)} fullWidth aria-labelledby="note-title">
      <DialogTitle id="note-title">{title}</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2, pt: 1 }}>
          <TextField
            type="date"
            label={t('common.date')}
            value={date}
            onChange={(e) => onDate(e.target.value)}
            error={Boolean(wrongDate)}
            helperText={wrongDate && t(`fieldErrors.${wrongDate}`)}
            slotProps={{ htmlInput: { max: todayISO() }, inputLabel: { shrink: true } }}
          />
          {replaces && (
            <Alert severity="warning">
              {t('diary.willReplace', { note: short(entry.note || '…') })}
              {entry.note && (
                <Box sx={{ mt: 1 }}>
                  <Button
                    color="inherit"
                    variant="tonal"
                    onClick={() => edit({ note: [entry.note, now.note.trim()].filter(Boolean).join('\n'), basedOn: entry.id })}
                  >
                    {t('diary.keepOld')}
                  </Button>
                </Box>
              )}
            </Alert>
          )}
          <TextField
            label={label}
            value={now.note}
            onChange={(e) => edit({ note: e.target.value })}
            multiline
            minRows={3}
            autoFocus
            helperText={entry && !replaces ? t('diary.alreadyWritten') : ' '} // the empty line keeps the dialog's size when the note arrives
            slotProps={{ htmlInput: { maxLength: 2000 } }}
          />
          {subjects.length > 0 && (
            <Autocomplete
              multiple
              options={subjects}
              getOptionLabel={(o) => o.name}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              value={now.picked}
              onChange={(_, v) => edit({ picked: v })}
              renderInput={(p) => <TextField {...p} label={t('diary.subjects')} />}
            />
          )}
          {oldPhoto && (
            <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
              <Box component="img" src={oldPhoto} alt="" sx={{ height: 64, borderRadius: '12px' }} />
              <Button onClick={() => edit({ noPhoto: entry.id })}>{t('common.removePhoto')}</Button>
            </Stack>
          )}
          <PhotoField file={now.photo} replaces={Boolean(oldPhoto)} onChange={(photo) => edit({ photo })} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2, gap: 1 }}>
        <DialogCancel />
        <Button variant="contained" onClick={submit} disabled={busy || loading || empty || Boolean(wrongDate) || (Boolean(entry) && !draft)}>
          {busy ? t('common.saving') : t('common.save')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}
