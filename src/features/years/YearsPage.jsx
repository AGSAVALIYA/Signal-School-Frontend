import { useState } from 'react';
import dayjs from 'dayjs';
import { Link as RouterLink, useNavigate } from 'react-router';
import { Button, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { isUnlocked, useYear } from '../../app/YearContext';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { EmptyState, PageHeader, Query } from '../../shared/components/ui';
import { Block, Row, Rows, Section } from '../../shared/components/pieces';
import { useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { fmtDate, fmtDateTime } from '../../shared/utils/format';
import { I } from '../../theme/icons';
import YearFields from './YearFields';
import { yearProblems } from './yearForm';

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
          <YearFields form={form} setForm={setForm} problems={tried ? problems : {}} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <DialogCancel />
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
        <DialogCancel />
        <Button type="submit" form="unlock-form" variant="contained" disabled={saving}>
          {saving ? t('common.saving') : t('years.unlock')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

// Children who are at the school but in no class of this year. In a prepared year most of them move up by themselves on the
// first day; only those whose class is not clear need somebody.
function WithoutClass({ y }) {
  const { t } = useTranslation();
  const q = useGet(`/academic-years/${y.id}/unplaced`);
  const waiting = (q.data?.data.promotions ?? []).filter((p) => y.status === 'active' || !p.targetKey).length;
  if (!waiting) return null;
  return (
    <Rows sx={{ mt: 1.5 }}>
      <Row wait to={`/years/${y.id}/children`} icon="students" title={t('years.withoutClass', { count: waiting })} detail={t('years.chooseClasses')} />
    </Rows>
  );
}

// What the dates mean for this year, in one sentence.
function stateOf(t, y, phase) {
  if (y.status === 'planned') return y.sectionCount ? t('years.startsBy', { date: fmtDate(y.startDate) }) : t('years.emptyPlanned');
  if (y.status === 'active' && phase !== 'running')
    return t(phase === 'over' ? 'year.ended' : 'year.before', { name: y.name, date: fmtDate(phase === 'over' ? y.endDate : y.startDate) });
  if (!isUnlocked(y)) return null;
  // A correction lasts minutes or hours; the time after a year for its results, weeks.
  const days = dayjs(y.unlockedUntil).diff(dayjs(), 'day') >= 1;
  return t('years.unlockedUntil', { time: days ? fmtDate(y.unlockedUntil) : fmtDateTime(y.unlockedUntil) });
}

function Year({ y, phase, current, opened, onOpen, lock, discard, onEdit, onUnlock }) {
  const { t } = useTranslation();
  const run = useAction();
  const confirm = useConfirm();
  const unlocked = isUnlocked(y);
  const busy = lock.isPending || discard.isPending;
  const text = stateOf(t, y, phase);
  const takeBack = async () => {
    const ok = await confirm({
      title: t('years.discardConfirm', { name: y.name }),
      text: y.sectionCount ? t('years.discardText', { name: current?.name }) : null,
      danger: true,
      confirmLabel: t('years.discard'),
    });
    if (ok) run(() => discard.mutateAsync(y.id), t('common.saved'));
  };
  return (
    <Block data-find={`year-${y.id}`}>
      <Section
        title={y.name}
        note={t(`year.status.${y.status}`)}
        action={
          (y.status !== 'closed' || unlocked) && (
            <IconButton color="primary" aria-label={`${t('common.edit')}: ${y.name}`} disabled={busy} onClick={onEdit}>
              <I.edit />
            </IconButton>
          )
        }
      >
        <Typography>
          {fmtDate(y.startDate)} – {fmtDate(y.endDate)}
        </Typography>
        <Typography>{[t('dashboard.classCount', { count: y.sectionCount }), t('classes.studentCount', { count: y.studentCount })].join(', ')}</Typography>
        {text && <Typography sx={{ fontWeight: 600, color: y.status === 'planned' && y.sectionCount ? 'success.main' : 'warning.main' }}>{text}</Typography>}
        {y.status !== 'closed' && y.sectionCount > 0 && <WithoutClass y={y} />}
        {y.status !== 'active' && (
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mt: 1 }}>
            {!opened && (
              <Button variant="tonal" disabled={busy} onClick={onOpen}>
                {t('students.viewYear')}
              </Button>
            )}
            {y.status === 'closed' && (
              <Button
                data-find="unlock"
                variant="tonal"
                disabled={busy}
                onClick={() => (unlocked ? run(() => lock.mutateAsync(y.id), t('common.saved')) : onUnlock())}
              >
                {t(unlocked ? 'years.lockAgain' : 'years.unlock')}
              </Button>
            )}
            {y.status === 'planned' && y.canDiscard && (
              <Button variant="tonal" color="error" disabled={busy} onClick={takeBack}>
                {t('years.discard')}
              </Button>
            )}
          </Stack>
        )}
      </Section>
    </Block>
  );
}

export default function YearsPage() {
  const { t } = useTranslation();
  const { current, selected, phase, setYear } = useYear();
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
  const lock = useSend((id) => api.post(`/academic-years/${id}/lock`), { invalidate: inv });
  const unlock = useSend(({ id, ...body }) => api.post(`/academic-years/${id}/unlock`, body), { invalidate: inv });
  const discard = useSend((id) => api.delete(`/academic-years/${id}`), { invalidate: inv });
  const prepared = q.data?.data.some((y) => y.status === 'planned');
  // The big blue button only when it is time: a year that has just begun needs no successor yet.
  const soon = current && (phase !== 'running' || dayjs(current.endDate).diff(dayjs(), 'day') <= 90);

  return (
    <>
      <PageHeader
        title={t('nav.years')}
        help={t('help.years')}
        actions={
          current &&
          !prepared && (
            <Button variant={soon ? 'contained' : 'tonal'} startIcon={<I.rollover />} component={RouterLink} to="/years/new">
              {t('years.startNew')}
            </Button>
          )
        }
      />
      <Query q={q}>
        {({ data: years }) => (
          <>
            {years.length ? (
              <Stack sx={{ gap: 1.5, maxWidth: 820 }}>
                {years.map((y) => (
                  <Year
                    key={y.id}
                    y={y}
                    phase={phase}
                    current={current}
                    opened={y.id === selected?.id}
                    onOpen={() => open(y)}
                    lock={lock}
                    discard={discard}
                    onEdit={() => setEditing(y)}
                    onUnlock={() => setUnlocking(y)}
                  />
                ))}
                {years.length > 1 && <Typography sx={{ color: 'text.secondary' }}>{t('help.yearsHistory')}</Typography>}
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
                saving={unlock.isPending}
                onClose={() => setUnlocking(null)}
                onSave={(body) => run(() => unlock.mutateAsync({ id: unlocking.id, ...body }), t('common.saved'))}
              />
            )}
          </>
        )}
      </Query>
    </>
  );
}
