import { useState } from 'react';
import { Button, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { todayISO } from '../../shared/utils/format';

const REASONS = ['migrated', 'dropped_out', 'transferred', 'tc_issued', 'other'];

// `since`: the day the child came, before which nobody can leave.
export default function LeaveDialog({ name, since, onSubmit, onClose }) {
  const { t } = useTranslation();
  // No reason is chosen in advance: the reports on why children leave are only useful when somebody chose it.
  const [form, setForm] = useState({ date: todayISO(), reason: '', note: '', toSchool: '' });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const asksSchool = ['transferred', 'tc_issued'].includes(form.reason);
  const problem = {
    date: !form.date ? 'REQUIRED' : form.date > todayISO() ? 'DATE_IN_FUTURE' : form.date < since ? 'BEFORE_ADMISSION' : null,
    reason: !form.reason,
  };
  const submit = async () => {
    setTried(true);
    if (problem.date || problem.reason) return;
    setBusy(true);
    const ok = await onSubmit({ ...form, toSchool: (asksSchool && form.toSchool.trim()) || null, note: form.note.trim() || null });
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <AppDialog onClose={onClose} unsaved={Boolean(form.reason || form.note || form.toSchool)} aria-labelledby="leave-title">
      <DialogTitle id="leave-title">{t('students.leaveTitle', { name })}</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2, pt: 1 }}>
          <Typography sx={{ color: 'text.secondary' }}>{t('students.leaveText')}</Typography>
          <TextField
            type="date"
            label={t('certificate.leftOn')}
            value={form.date}
            onChange={set('date')}
            error={Boolean(problem.date)}
            helperText={problem.date && t(`fieldErrors.${problem.date}`)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: since, max: todayISO() } }}
          />
          <TextField
            select
            label={t('students.leaveReason')}
            value={form.reason}
            onChange={set('reason')}
            error={tried && problem.reason}
            helperText={tried && problem.reason ? t('students.chooseReason') : undefined}
          >
            {REASONS.map((r) => (
              <MenuItem key={r} value={r}>
                {t(`students.reasons.${r}`)}
              </MenuItem>
            ))}
          </TextField>
          {asksSchool && <TextField label={t('certificate.toSchool')} value={form.toSchool} onChange={set('toSchool')} />}
          <TextField
            label={t('common.notes')}
            value={form.note}
            onChange={set('note')}
            helperText={t('students.leaveNoteHint')}
            multiline
            minRows={2}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2, gap: 1, flexWrap: 'wrap' }}>
        <DialogCancel />
        <Button variant="contained" color="warning" onClick={submit} disabled={busy}>
          {busy ? t('common.saving') : t('students.markLeft')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}
