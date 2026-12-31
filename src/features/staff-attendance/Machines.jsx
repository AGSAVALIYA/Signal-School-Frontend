import { Fragment, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Box, Button, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useSend } from '../../api/hooks';
import { api } from '../../api/client';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { Field } from '../../shared/components/fields';
import { Fact, Facts, Section } from '../../shared/components/pieces';
import { EmptyState } from '../../shared/components/ui';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { fmtDateTime } from '../../shared/utils/format';
import { I } from '../../theme/icons';

const INV = ['/staff-attendance'];

// A new machine, or another name or number for one that is there.
export function MachineDialog({ machine, onClose, onSaved }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const { control, handleSubmit, setError, formState } = useForm({
    defaultValues: { name: machine?.name ?? t('staffAttendance.mainDoor'), serial: machine?.serial ?? '' },
  });
  const save = useSend((body) => (machine ? api.patch(`/staff-attendance/machines/${machine.id}`, body) : api.post('/staff-attendance/machines', body)), {
    invalidate: INV,
  });
  const submit = handleSubmit(async (values) => {
    const empty = ['name', 'serial'].filter((key) => !values[key].trim());
    if (empty.length) return empty.forEach((key) => setError(key, { message: 'REQUIRED' }, { shouldFocus: true }));
    if (!/^[\w-]{4,60}$/.test(values.serial.replace(/\s+/g, ''))) return setError('serial', { message: 'INVALID' }, { shouldFocus: true });
    try {
      await save.mutateAsync(values);
      return onSaved();
    } catch (err) {
      if (err.code === 'MACHINE_TAKEN') return setError('serial', { message: 'MACHINE_TAKEN' }, { shouldFocus: true });
      return notify.error(err);
    }
  });
  return (
    <AppDialog onClose={onClose} unsaved={formState.isDirty} maxWidth="xs" fullWidth aria-labelledby="machine-title">
      <DialogTitle id="machine-title">{t(machine ? 'staffAttendance.changeMachine' : 'staffAttendance.addMachine')}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="machine" onSubmit={submit} noValidate sx={{ gap: 2, pt: 1 }}>
          <Field control={control} name="serial" label={t('staffAttendance.serial')} helperText={t('staffAttendance.serialHelp')} required autoFocus />
          <Field control={control} name="name" label={t('staffAttendance.machineName')} helperText={t('staffAttendance.machineNameHelp')} required />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <DialogCancel />
        <Button type="submit" form="machine" variant="contained" disabled={save.isPending}>
          {save.isPending ? t('common.saving') : t(machine ? 'common.save' : 'common.add')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

const Steps = styled('ol')(({ theme: th }) => ({
  margin: 0,
  paddingInlineStart: 22,
  display: 'grid',
  gap: 8,
  // The address is copied letter by letter, so it is not broken in two.
  '& dl': { display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 18px', margin: '8px 0 0', [th.breakpoints.down('sm')]: { display: 'block' } },
  '& dt': { color: th.palette.text.secondary },
  '& dd': { margin: 0, fontWeight: 700, whiteSpace: 'nowrap', [th.breakpoints.down('sm')]: { marginBottom: 8, fontSize: '1.08rem' } },
}));

// What to type on the machine itself. Most of them cannot do https, so the port is the one of http.
function HowTo() {
  const { t } = useTranslation();
  const { hostname, port } = window.location;
  const w = (key) => t(`staffAttendance.how.${key}`);
  return (
    <Box sx={{ bgcolor: 'background.paper', borderRadius: '24px', p: 2.5 }}>
      <Typography variant="h3" sx={{ mb: 1.25 }}>
        {w('title')}
      </Typography>
      <Steps>
        <li>{w('internet')}</li>
        <li>
          {w('open')}
          <dl>
            {[
              [w('address'), hostname],
              [w('port'), port || '80'],
              [w('domain'), w('on')],
              [w('https'), w('off')],
              [w('realtime'), w('on')],
            ].map(([name, value]) => (
              <Fragment key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </Fragment>
            ))}
          </dl>
        </li>
        <li>{w('restart')}</li>
        <li>{w('wait')}</li>
      </Steps>
    </Box>
  );
}

function Machine({ machine: x }) {
  const { t } = useTranslation();
  const run = useAction();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(false);
  const [help, setHelp] = useState(false);
  const fetchAll = useSend(() => api.patch(`/staff-attendance/machines/${x.id}`, { fetchAll: true }), { invalidate: INV });
  const remove = useSend(() => api.delete(`/staff-attendance/machines/${x.id}`), { invalidate: INV });
  const onRemove = async () => {
    const ok = await confirm({
      title: t('staffAttendance.removeConfirm', { name: x.name }),
      text: t('staffAttendance.removeText'),
      danger: true,
      confirmLabel: t('staffAttendance.remove'),
    });
    if (ok) run(() => remove.mutateAsync(), t('staffAttendance.removed'));
  };
  const state = x.connected ? 'connected' : x.lastSeenAt ? 'offline' : 'waiting';
  return (
    <Section
      title={x.name}
      note={
        <Box
          component="span"
          role="status"
          sx={{ color: { connected: 'success.main', offline: 'error.main', waiting: 'warning.dark' }[state], fontWeight: 700 }}
        >
          {t(`staffAttendance.state.${state}`, { time: fmtDateTime(x.lastSeenAt) })}
        </Box>
      }
    >
      <Stack sx={{ gap: 1.5, mt: 1 }}>
        <Facts>
          <Fact label={t('staffAttendance.serial')}>{x.serial}</Fact>
          <Fact label={t('staffAttendance.peopleOnIt')}>{x.people}</Fact>
          <Fact label={t('staffAttendance.punches')}>{x.punches}</Fact>
          <Fact label={t('staffAttendance.lastPunch')}>{x.lastPunchAt ? fmtDateTime(x.lastPunchAt) : '–'}</Fact>
        </Facts>
        {x.clockAhead && <Alert severity="warning">{t('staffAttendance.clockAhead')}</Alert>}
        {x.connected && x.fetching && <Alert severity="info">{t('staffAttendance.fetching')}</Alert>}
        {x.lastSeenAt && x.problem && !x.punches && <Alert severity="warning">{t('staffAttendance.problem', { what: x.problem })}</Alert>}
        {(state === 'waiting' || help) && <HowTo />}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button variant="tonal" startIcon={<I.edit />} onClick={() => setEditing(true)}>
            {t('common.edit')}
          </Button>
          {state !== 'waiting' && (
            <>
              <Button
                variant="tonal"
                startIcon={<I.download />}
                disabled={x.fetching || fetchAll.isPending}
                onClick={() => run(() => fetchAll.mutateAsync(), t('staffAttendance.fetching'))}
              >
                {t('staffAttendance.fetchAll')}
              </Button>
              <Button variant="tonal" startIcon={<I.help />} aria-expanded={help} onClick={() => setHelp(!help)}>
                {t('staffAttendance.how.title')}
              </Button>
            </>
          )}
          <Button color="error" startIcon={<I.delete />} disabled={remove.isPending} onClick={onRemove}>
            {t('staffAttendance.remove')}
          </Button>
        </Box>
      </Stack>
      {editing && <MachineDialog machine={x} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} />}
    </Section>
  );
}

export default function Machines({ machines }) {
  const { t } = useTranslation();
  if (!machines.length) return <EmptyState icon="history" title={t('staffAttendance.start')} text={t('staffAttendance.startText')} />;
  return (
    <Stack sx={{ gap: 4 }}>
      {machines.map((x) => (
        <Machine key={x.id} machine={x} />
      ))}
    </Stack>
  );
}
