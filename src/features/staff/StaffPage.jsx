import { useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { Alert, Box, Button, DialogActions, DialogContent, DialogTitle, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGetPages, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { keyring, withKey } from '../../api/once';
import Segments from '../../shared/components/Segments';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { EmptyState, ListSkeleton, PageHeader, Query, ShowMore } from '../../shared/components/ui';
import DataTable from '../../shared/components/DataTable';
import { Face } from '../../shared/components/LongList';
import { Row, Rows } from '../../shared/components/pieces';
import useAdding from '../../shared/hooks/useAdding';
import useDebounce from '../../shared/hooks/useDebounce';
import useDesktop from '../../shared/hooks/useDesktop';
import { fmtDateTime } from '../../shared/utils/format';
import { useNotify } from '../../shared/hooks/useNotify';
import TempPasswordDialog from './TempPasswordDialog';
import StaffFields, { NO_PERSON, contactBody, logsIn, showStaffErrors, staffProblem } from './StaffFields';
import { can, roleName } from '../../shared/utils/permissions';
import { useAuth } from '../../app/AuthContext';
import { roleBody } from './roles';
import { I } from '../../theme/icons';

function AddDialog({ onClose, onCreated }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [duplicate, setDuplicate] = useState(false);
  const { control, handleSubmit, setError, formState } = useForm({ defaultValues: NO_PERSON });
  // Sent again after a lost answer, the person is still added once.
  const [once] = useState(keyring);
  const create = useSend((body) => api.post('/users', body, withKey(once.keyFor(body))), { invalidate: ['/users', '/dashboard', '/organization'] });
  const submit = handleSubmit(async (values) => {
    setDuplicate(false);
    const wrong = staffProblem(values);
    if (wrong) return setError(wrong[0], { message: wrong[1] }, { shouldFocus: true });
    try {
      const { data } = await create.mutateAsync({ ...contactBody(values), ...roleBody(values.role) });
      if (!logsIn(values)) {
        notify.success(t('staff.supportAdded', { name: data.user.name }));
        return onClose();
      }
      return onCreated(data);
    } catch (err) {
      const r = showStaffErrors(err, setError);
      setDuplicate(r.duplicate);
      return r.shown || notify.error(err);
    }
  });
  return (
    <AppDialog onClose={onClose} unsaved={formState.isDirty} maxWidth="xs" fullWidth aria-labelledby="add-user-title">
      <DialogTitle id="add-user-title">{t('staff.add')}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="add-user" onSubmit={submit} noValidate sx={{ gap: 2, pt: 1 }}>
          {duplicate && <Alert severity="error">{t('staff.alreadyRegistered')}</Alert>}
          <StaffFields control={control} autoFocus />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <DialogCancel />
        <Button type="submit" form="add-user" variant="contained" disabled={create.isPending}>
          {create.isPending ? t('common.saving') : t('common.add')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

function StaffTable({ rows }) {
  const { t } = useTranslation();
  return (
    <DataTable
      label={t('nav.staff')}
      rows={rows}
      to={(u) => `/staff/${u.id}`}
      columns={[
        {
          key: 'name',
          title: t('common.name'),
          cell: (u) => (
            <>
              <Face name={u.name} src={u.thumbUrl} />
              <b>{u.name}</b>
            </>
          ),
        },
        { key: 'role', title: t('staff.role'), cell: (u) => roleName(t, u) },
        { key: 'phone', title: t('staff.phone'), short: true, cell: (u) => u.phone },
        { key: 'email', title: t('staff.email'), cell: (u) => u.email },
        ...(rows.some((u) => u.username) ? [{ key: 'username', title: t('staff.username'), cell: (u) => u.username }] : []),
        {
          key: 'login',
          title: t('staff.lastLoginTitle'),
          short: true,
          quiet: true,
          cell: (u) => (u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : logsIn(u) && t('staff.never')),
        },
      ]}
    />
  );
}

export default function StaffPage() {
  const { t } = useTranslation();
  // In the address, so that Back from a person and the search lead to the same list.
  const [params, setParams] = useSearchParams();
  const status = params.get('status') === 'inactive' ? 'inactive' : 'active';
  const setStatus = (v) => setParams(v === 'active' ? {} : { status: v }, { replace: true, preventScrollReset: true });
  const [text, setText] = useState('');
  const search = useDebounce(text.trim());
  const desktop = useDesktop();
  const [adding, setAdding] = useAdding();
  const [created, setCreated] = useState(null);
  const { access } = useAuth();
  const q = useGetPages('/users', { status, q: search || undefined });
  return (
    <>
      <PageHeader
        title={t('nav.staff')}
        subtitle={q.data?.meta ? t('staff.count', { count: q.data.meta.total }) : undefined}
        actions={
          <>
            {can(access, 'org.manage') && (
              <Button variant="tonal" component={RouterLink} to="/staff/roles">
                {t('roles.title')}
              </Button>
            )}
            <Button variant="contained" startIcon={<I.addPerson />} onClick={() => setAdding(true)}>
              {t('staff.add')}
            </Button>
          </>
        }
      />
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row-reverse' }, justifyContent: 'flex-end', gap: 1.5, mb: 2 }}>
        <Segments
          aria-label={t('nav.staff')}
          value={status}
          onChange={setStatus}
          items={['active', 'inactive'].map((k) => ({ value: k, label: t(`staff.${k}`) }))}
          sx={{ '&&': { minWidth: 0 }, '& button': { minHeight: { md: 56 }, px: { md: 2.5 } } }}
        />
        <TextField
          placeholder={t('staff.searchPlaceholder')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          sx={{ flex: 1 }}
          slotProps={{
            htmlInput: { 'aria-label': t('common.search'), type: 'search' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <I.search />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) =>
          data.length ? (
            <>
              {desktop ? (
                <StaffTable rows={data} />
              ) : (
                <Rows>
                  {data.map((u) => (
                    <Row
                      key={u.id}
                      to={`/staff/${u.id}`}
                      face={<Face name={u.name} src={u.thumbUrl} />}
                      title={u.name}
                      detail={[roleName(t, u), u.phone || u.email || u.username].filter(Boolean).join(', ')}
                    />
                  ))}
                </Rows>
              )}
              <ShowMore q={q} />
            </>
          ) : search ? (
            <EmptyState icon="search" title={t('staff.noMatch')} text={t('staff.noMatchText')} />
          ) : (
            <EmptyState icon="staff" title={t('staff.none')} />
          )
        }
      </Query>
      {adding && (
        <AddDialog
          onClose={() => setAdding(false)}
          onCreated={(d) => {
            setAdding(false);
            setCreated(d);
          }}
        />
      )}
      {created &&
        (created.tempPassword ? (
          <TempPasswordDialog
            name={created.user.name}
            phone={created.user.phone}
            email={created.user.email}
            username={created.user.username}
            password={created.tempPassword}
            onClose={() => setCreated(null)}
          />
        ) : (
          <AppDialog onClose={() => setCreated(null)} maxWidth="xs" aria-label={t('staff.add')}>
            <DialogContent>
              <Typography>{t('staff.linkedExisting', { name: created.user.name })}</Typography>
            </DialogContent>
            <DialogActions sx={{ p: 2 }}>
              <Button variant="contained" onClick={() => setCreated(null)}>
                {t('common.close')}
              </Button>
            </DialogActions>
          </AppDialog>
        ))}
    </>
  );
}
