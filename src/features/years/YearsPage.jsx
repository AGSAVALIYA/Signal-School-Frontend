import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { Alert, Button, Card, CardContent, Chip, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useYear } from '../../app/YearContext';
import AppDialog from '../../shared/components/AppDialog';
import { EmptyState, PageHeader, Query } from '../../shared/components/ui';
import { useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { fmtDate, fmtDateTime } from '../../shared/utils/format';
import { useIcons } from '../../theme/LookContext';
import YearFields from './YearFields';
import { yearProblems } from './yearForm';

const COLOR = { active: 'success', planned: 'info', closed: 'default' };

function YearDialog({ year, years, saving, onClose, onSave }) {
  const { t } = useTranslation();
  const [start] = useState({ name: year?.name || '', startDate: year?.startDate || '', endDate: year?.endDate || '' });
  const [form, setForm] = useState(start);
  const [tried, setTried] = useState(false);
  const problems = yearProblems(
    form,
    years.filter((y) => y.id !== year?.id),
  );
  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    if (!Object.keys(problems).length && (await onSave({ ...form, name: form.name.trim() }))) onClose();
  };
  return (
    <AppDialog onClose={onClose} unsaved={form !== start} maxWidth="xs" aria-labelledby="year-dialog-title">
      <DialogTitle id="year-dialog-title">{year ? t('years.edit') : t('years.add')}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="year-form" noValidate onSubmit={submit} sx={{ gap: 2, pt: 1 }}>
          {!year && years.length > 0 && <Alert severity="info">{t('years.addText')}</Alert>}
          <YearFields form={form} setForm={setForm} problems={tried ? problems : {}} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="year-form" variant="contained" disabled={saving}>
          {saving ? t('common.saving') : t('common.save')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

const MINUTES = [30, 60, 120, 240];

function UnlockDialog({ year, saving, onClose, onSave }) {
  const { t } = useTranslation();
  const [minutes, setMinutes] = useState(60);
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const short = reason.trim().length < 3;
  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    if (!short && (await onSave({ minutes, reason: reason.trim() }))) onClose();
  };
  return (
    <AppDialog onClose={onClose} unsaved={Boolean(reason)} maxWidth="xs" aria-labelledby="unlock-title">
      <DialogTitle id="unlock-title">{t('years.unlockTitle', { name: year.name })}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="unlock-form" noValidate onSubmit={submit} sx={{ gap: 2, pt: 1 }}>
          <Typography sx={{ color: 'text.secondary' }}>{t('years.unlockText')}</Typography>
          <TextField select label={t('years.unlockFor')} value={minutes} onChange={(e) => setMinutes(e.target.value)}>
            {MINUTES.map((m) => (
              <MenuItem key={m} value={m}>
                {m < 60 ? t('years.minutes', { count: m }) : t('years.hours', { count: m / 60 })}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label={t('years.unlockReason')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            error={tried && short}
            helperText={tried && short ? t('years.reasonShort') : t('years.reasonHint')}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="unlock-form" variant="contained" disabled={saving}>
          {saving ? t('common.saving') : t('years.unlock')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

function YearCard({ y, current, opened, onOpen, action, remove, onEdit, onUnlock }) {
  const { t } = useTranslation();
  const run = useAction();
  const confirm = useConfirm();
  const unlocked = y.status === 'closed' && y.unlockedUntil && new Date(y.unlockedUntil) > new Date();
  const busy = action.isPending || remove.isPending;
  const send = (verb) => run(() => action.mutateAsync({ id: y.id, verb }), t('common.saved'));
  return (
    <Card sx={{ height: '100%', ...(y.status === 'active' && { borderLeft: 6, borderLeftColor: 'success.main', borderLeftStyle: 'solid' }) }}>
      <CardContent sx={{ display: 'grid', gap: 1 }}>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
          <Typography variant="h3" component="h2" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
            {y.name}
          </Typography>
          <Chip color={COLOR[y.status]} label={t(`year.status.${y.status}`)} />
        </Stack>
        <Typography sx={{ color: 'text.secondary' }}>
          {fmtDate(y.startDate)} – {fmtDate(y.endDate)}
        </Typography>
        <Typography>{t('years.counts', { sections: y.sectionCount, students: y.studentCount })}</Typography>
        {unlocked && (
          <Chip color="warning" sx={{ justifySelf: 'start', maxWidth: '100%' }} label={t('years.unlockedUntil', { time: fmtDateTime(y.unlockedUntil) })} />
        )}
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mt: 1 }}>
          {y.status !== 'active' && !opened && (
            <Button size="small" variant="outlined" disabled={busy} onClick={onOpen}>
              {t('students.viewYear')}
            </Button>
          )}
          <Button size="small" disabled={busy} onClick={onEdit}>
            {t('common.edit')}
          </Button>
          {y.status !== 'active' && (
            <Button
              size="small"
              disabled={busy}
              variant={y.status === 'planned' ? 'contained' : 'text'}
              onClick={async () =>
                (await confirm({
                  title: t('years.activateConfirm', { name: y.name }),
                  text: current ? t('years.activateText', { name: current.name }) : null,
                  confirmLabel: t('years.activate'),
                })) && send('activate')
              }
            >
              {t('years.activate')}
            </Button>
          )}
          {y.status === 'active' && (
            <Button
              size="small"
              color="error"
              disabled={busy}
              onClick={async () =>
                (await confirm({
                  title: t('years.closeConfirm', { name: y.name }),
                  text: t('years.closeText'),
                  danger: true,
                  confirmLabel: t('years.close'),
                })) && send('close')
              }
            >
              {t('years.close')}
            </Button>
          )}
          {y.status === 'closed' && (
            <Button size="small" disabled={busy} onClick={() => (unlocked ? send('close') : onUnlock())}>
              {t(unlocked ? 'years.lockAgain' : 'years.unlock')}
            </Button>
          )}
          {y.status === 'planned' && !y.studentCount && (
            <Button
              size="small"
              color="error"
              disabled={busy}
              onClick={async () =>
                (await confirm({ title: t('years.deleteConfirm', { name: y.name }), danger: true, confirmLabel: t('common.delete') })) &&
                run(() => remove.mutateAsync(y.id), t('common.saved'))
              }
            >
              {t('common.delete')}
            </Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function YearsPage() {
  const { t } = useTranslation();
  const I = useIcons();
  const { current, selected, setYear } = useYear();
  const navigate = useNavigate();
  // An old year is there to be looked at; a planned one to get its classes and subjects ready.
  const open = (y) => {
    setYear(y.id);
    navigate(y.status === 'planned' ? '/classes' : '/dashboard');
  };
  const q = useGet('/academic-years', undefined, { staleTime: 60000 });
  const run = useAction();
  const [editing, setEditing] = useState(null);
  const [unlocking, setUnlocking] = useState(null);
  const inv = ['/academic-years', '/sections', '/today', '/dashboard', '/students', '/attendance'];
  const save = useSend(({ id, ...body }) => (id ? api.patch(`/academic-years/${id}`, body) : api.post('/academic-years', body)), { invalidate: inv });
  const action = useSend(({ id, verb, body }) => api.post(`/academic-years/${id}/${verb}`, body), { invalidate: inv });
  const remove = useSend((id) => api.delete(`/academic-years/${id}`), { invalidate: inv });

  return (
    <>
      <PageHeader
        title={t('nav.years')}
        help={t('help.years')}
        actions={
          <>
            {current && (
              <Button variant="contained" startIcon={<I.rollover />} component={RouterLink} to="/years/new">
                {t('years.startNew')}
              </Button>
            )}
            {q.data?.data.length > 0 && (
              <Button variant="outlined" onClick={() => setEditing({})}>
                {t('years.add')}
              </Button>
            )}
          </>
        }
      />
      <Query q={q}>
        {({ data: years }) => (
          <>
            {years.length ? (
              <Stack sx={{ gap: 2 }}>
                <Grid container spacing={2}>
                  {years.map((y) => (
                    <Grid size={{ xs: 12, md: 6 }} key={y.id}>
                      <YearCard
                        y={y}
                        current={current}
                        opened={y.id === selected?.id}
                        onOpen={() => open(y)}
                        action={action}
                        remove={remove}
                        onEdit={() => setEditing(y)}
                        onUnlock={() => setUnlocking(y)}
                      />
                    </Grid>
                  ))}
                </Grid>
                {years.length > 1 && <Alert severity="info">{t('help.yearsHistory')}</Alert>}
              </Stack>
            ) : (
              <EmptyState
                icon="years"
                title={t('years.none')}
                text={t('years.noneText')}
                action={
                  <Button variant="contained" onClick={() => setEditing({})}>
                    {t('years.add')}
                  </Button>
                }
              />
            )}
            {editing && (
              <YearDialog
                year={editing.id ? editing : null}
                years={years}
                saving={save.isPending}
                onClose={() => setEditing(null)}
                onSave={(form) => run(() => save.mutateAsync({ id: editing.id, ...form }), t('common.saved'))}
              />
            )}
            {unlocking && (
              <UnlockDialog
                year={unlocking}
                saving={action.isPending}
                onClose={() => setUnlocking(null)}
                onSave={(body) => run(() => action.mutateAsync({ id: unlocking.id, verb: 'unlock', body }), t('common.saved'))}
              />
            )}
          </>
        )}
      </Query>
    </>
  );
}
