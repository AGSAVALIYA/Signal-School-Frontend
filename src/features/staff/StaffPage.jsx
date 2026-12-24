import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Box, Button, DialogActions, DialogContent, DialogTitle, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGetPages, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { keyring, withKey } from '../../api/once';
import Segments from '../../shared/components/Segments';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { EmptyState, ListSkeleton, PageHeader, Query, ShowMore } from '../../shared/components/ui';
import { Face } from '../../shared/components/LongList';
import { Row, Rows } from '../../shared/components/pieces';
import useDebounce from '../../shared/hooks/useDebounce';
import { useNotify } from '../../shared/hooks/useNotify';
import TempPasswordDialog from './TempPasswordDialog';
import StaffFields, { contactBody, showStaffErrors } from './StaffFields';
import { I } from '../../theme/icons';

function AddDialog({ onClose, onCreated }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [duplicate, setDuplicate] = useState(false);
  const { control, handleSubmit, setError, formState } = useForm({ defaultValues: { name: '', email: '', phone: '', role: 'teacher' } });
  // Sent again after a lost answer, the person is still added once.
  const [once] = useState(keyring);
  const create = useSend((body) => api.post('/users', body, withKey(once.keyFor(body))), { invalidate: ['/users', '/dashboard', '/organization'] });
  const submit = handleSubmit(async (values) => {
    setDuplicate(false);
    if (!values.name.trim()) return setError('name', { message: 'REQUIRED' }, { shouldFocus: true });
    if (!values.phone.trim() && !values.email.trim()) return setError('phone', { message: 'REQUIRED' }, { shouldFocus: true });
    try {
      const { data } = await create.mutateAsync({ ...contactBody(values), role: values.role });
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

export default function StaffPage() {
  const { t } = useTranslation();
  const [status, setStatus] = useState('active');
  const [text, setText] = useState('');
  const search = useDebounce(text.trim());
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState(null);
  const q = useGetPages('/users', { status, q: search || undefined });
  return (
    <>
      <PageHeader
        title={t('nav.staff')}
        actions={
          <Button variant="contained" startIcon={<I.addPerson />} onClick={() => setAdding(true)}>
            {t('staff.add')}
          </Button>
        }
      />
      <Segments
        aria-label={t('nav.staff')}
        value={status}
        onChange={setStatus}
        items={['active', 'inactive'].map((k) => ({ value: k, label: t(`staff.${k}`) }))}
        sx={{ mb: 2 }}
      />
      <TextField
        placeholder={t('staff.searchPlaceholder')}
        value={text}
        onChange={(e) => setText(e.target.value)}
        sx={{ mb: 1.5, maxWidth: { sm: 420 } }}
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
      <Query q={q} loading={<ListSkeleton />}>
        {({ data, meta }) =>
          data.length ? (
            <Box sx={{ maxWidth: 820 }}>
              <Typography sx={{ color: 'text.secondary', mb: 1 }} role="status">
                {t('staff.count', { count: meta.total })}
              </Typography>
              <Rows>
                {data.map((u) => (
                  <Row
                    key={u.id}
                    to={`/staff/${u.id}`}
                    face={<Face name={u.name} src={u.thumbUrl} />}
                    title={u.name}
                    detail={[t(`staff.roles.${u.role}`), u.phone || u.email].filter(Boolean).join(', ')}
                  />
                ))}
              </Rows>
              <ShowMore q={q} />
            </Box>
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
            password={created.tempPassword}
            onClose={() => setCreated(null)}
          />
        ) : (
          <AppDialog onClose={() => setCreated(null)} maxWidth="xs">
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
