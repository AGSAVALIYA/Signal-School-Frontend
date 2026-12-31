import { useState } from 'react';
import { Alert, Button, Checkbox, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { isStaff } from '../../shared/utils/permissions';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { EmptyState, Query } from '../../shared/components/ui';
import { Block, Blocks } from '../../shared/components/pieces';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { fmtDate, todayISO } from '../../shared/utils/format';
import { typedNumber } from '../../shared/utils/number';
import { I } from '../../theme/icons';
import FileInput from './FileInput';
import HealthFiles, { sendFile } from './HealthFiles';
import { MOST, isPdf, sendAll } from './files';

const LIMITS = { heightCm: { min: 30, max: 250 }, weightKg: { min: 2, max: 200 } };
const outside = (k, v) => typedNumber(v) !== null && !(typedNumber(v) >= LIMITS[k].min && typedNumber(v) <= LIMITS[k].max);

function HealthDialog({ onSave, onClose }) {
  const { t } = useTranslation();
  const [blank] = useState(() => ({ checkedOn: todayISO(), heightCm: '', weightKg: '', needsFollowUp: false, notes: '' }));
  const [form, setForm] = useState(blank);
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const nothing = !form.heightCm.trim() && !form.weightKg.trim() && !form.notes.trim();
  const empty = nothing && !files.length;
  const wrongDate = !form.checkedOn ? 'REQUIRED' : form.checkedOn > todayISO() ? 'DATE_IN_FUTURE' : null;
  const invalid = Boolean(wrongDate) || Object.keys(LIMITS).some((k) => outside(k, form[k]));
  const submit = async (e) => {
    e.preventDefault();
    if (busy || empty || invalid) return;
    setBusy(true);
    const values = { ...form, heightCm: typedNumber(form.heightCm), weightKg: typedNumber(form.weightKg), notes: form.notes.trim() || null };
    const ok = await onSave({ ...values, ...(files.length > 0 && { withFiles: true }) }, files);
    setBusy(false);
    if (ok) onClose();
  };
  const measure = (k) => (
    <TextField
      label={t(`health.${k}`)}
      value={form[k]}
      onChange={set(k)}
      error={outside(k, form[k])}
      helperText={outside(k, form[k]) ? t('health.range', LIMITS[k]) : undefined}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { inputMode: 'decimal' } }}
    />
  );
  return (
    <AppDialog onClose={onClose} unsaved={form !== blank || files.length > 0} fullWidth aria-labelledby="health-title">
      <DialogTitle id="health-title">{t('health.add')}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="health-form" onSubmit={submit} noValidate sx={{ gap: 2, pt: 1 }}>
          <TextField
            type="date"
            label={t('health.checkedOn')}
            value={form.checkedOn}
            onChange={set('checkedOn')}
            error={Boolean(wrongDate)}
            helperText={wrongDate && t(`fieldErrors.${wrongDate}`)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: todayISO() } }}
          />
          <Stack direction="row" sx={{ gap: 2 }}>
            {measure('heightCm')}
            {measure('weightKg')}
          </Stack>
          <TextField
            label={t('health.notes')}
            // The tick alone says nothing to the next one who opens it, and Save stays grey: say why.
            helperText={form.needsFollowUp && nothing ? t('health.whatFor') : t('health.notesHint')}
            error={form.needsFollowUp && nothing && empty}
            value={form.notes}
            onChange={set('notes')}
            multiline
            minRows={2}
            slotProps={{ htmlInput: { maxLength: 1000 } }}
          />
          <FormControlLabel control={<Checkbox checked={form.needsFollowUp} onChange={set('needsFollowUp')} />} label={t('health.needsFollowUp')} />
          <Stack sx={{ gap: 0.5 }}>
            {files.map((file, i) => (
              <Stack key={`${file.name}.${file.lastModified}.${file.size}`} direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                {isPdf(file) ? <I.pdf /> : <I.camera />}
                <Typography noWrap sx={{ flex: 1, minWidth: 0 }}>
                  {file.name}
                </Typography>
                <IconButton
                  aria-label={`${t('common.delete')}: ${file.name}`}
                  disabled={busy}
                  onClick={() => setFiles((list) => list.filter((_, at) => at !== i))}
                >
                  <I.close />
                </IconButton>
              </Stack>
            ))}
            {files.length < MOST && (
              <FileInput onFiles={(more) => setFiles((list) => [...list, ...more].slice(0, MOST))}>
                {(choose, preparing) => (
                  <Button variant="tonal" startIcon={<I.attach />} onClick={choose} disabled={preparing || busy} sx={{ alignSelf: 'flex-start' }}>
                    {t('health.addFile')}
                  </Button>
                )}
              </FileInput>
            )}
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2, gap: 1 }}>
        <DialogCancel />
        <Button type="submit" form="health-form" variant="contained" disabled={busy || empty || invalid}>
          {busy ? t('common.saving') : t('common.save')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

// Check-ups from health camps: growth (height/weight) and anything the doctor should see again.
export default function HealthTab({ studentId, canWrite }) {
  const { t } = useTranslation();
  const { me, role } = useAuth();
  const run = useAction();
  const notify = useNotify();
  const confirm = useConfirm();
  const [adding, setAdding] = useState(false);
  const q = useGet(`/students/${studentId}/health`);
  const inv = { invalidate: ['/students', '/health', '/dashboard'] };
  // The check-up first, then its files one by one. When some do not arrive, the check-up is there and they are added to it again.
  const add = useSend(async ({ body, files }) => {
    const { data } = await api.post(`/students/${studentId}/health`, body);
    return sendAll(files, (file) => sendFile(data.id, file));
  }, inv);
  const save = async (body, files) => {
    const sent = await run(() => add.mutateAsync({ body, files }));
    if (sent?.failed.length) notify.error(t('health.filesMissing', { count: sent.failed.length }));
    else if (sent) notify.success(t('common.saved'));
    return sent;
  };
  const remove = useSend((id) => api.delete(`/health/${id}`), inv);
  return (
    <Stack sx={{ gap: 2, maxWidth: 720 }}>
      {canWrite && (
        <Button startIcon={<I.add />} variant="tonal" onClick={() => setAdding(true)} sx={{ alignSelf: 'flex-start' }}>
          {t('health.add')}
        </Button>
      )}
      {adding && <HealthDialog onClose={() => setAdding(false)} onSave={save} />}
      <Query q={q}>
        {({ data }) =>
          data.length ? (
            <>
              {data[0].needsFollowUp && (
                <Alert severity="warning" icon={<I.health />}>
                  {t('health.followUpNeeded')}
                </Alert>
              )}
              <Blocks>
                {data.map((h) => {
                  const mayChange = (h.createdBy === me.id || isStaff(role)) && canWrite;
                  return (
                    <Block as="article" key={h.id}>
                      <Stack direction="row" sx={{ gap: 1, alignItems: 'center', minHeight: 44 }}>
                        <Typography sx={{ fontWeight: 700, flex: 1 }}>{fmtDate(h.checkedOn)}</Typography>
                        {mayChange && (
                          <IconButton
                            aria-label={`${t('common.delete')}: ${fmtDate(h.checkedOn)}`}
                            onClick={async () =>
                              (await confirm({ title: t('health.deleteConfirm'), danger: true, confirmLabel: t('common.delete') })) &&
                              run(() => remove.mutateAsync(h.id))
                            }
                          >
                            <I.delete />
                          </IconButton>
                        )}
                      </Stack>
                      <Typography>
                        {[
                          h.heightCm !== null && t('health.heightValue', { value: h.heightCm }),
                          h.weightKg !== null && t('health.weightValue', { value: h.weightKg }),
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </Typography>
                      {h.notes && <Typography sx={{ whiteSpace: 'pre-wrap' }}>{h.notes}</Typography>}
                      {h.needsFollowUp && <Typography sx={{ color: 'warning.main', fontWeight: 600 }}>{t('health.needsFollowUp')}</Typography>}
                      <HealthFiles check={h} canChange={mayChange} invalidate={inv.invalidate} />
                      {h.author && (
                        <Typography sx={{ color: 'text.secondary', fontSize: '0.92rem', mt: 0.5 }}>{t('diary.byAuthor', { name: h.author })}</Typography>
                      )}
                    </Block>
                  );
                })}
              </Blocks>
            </>
          ) : (
            <EmptyState icon="health" title={t('health.empty')} text={t('health.emptyText')} />
          )
        }
      </Query>
    </Stack>
  );
}
