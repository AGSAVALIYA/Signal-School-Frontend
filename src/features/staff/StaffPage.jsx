import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { useForm } from 'react-hook-form';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGetPages, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import AppDialog from '../../shared/components/AppDialog';
import { EmptyState, ListSkeleton, PageHeader, Query, ShowMore } from '../../shared/components/ui';
import useDebounce from '../../shared/hooks/useDebounce';
import { useNotify } from '../../shared/hooks/useNotify';
import { initials } from '../../shared/utils/format';
import TempPasswordDialog from './TempPasswordDialog';
import StaffFields, { contactBody, showStaffErrors } from './StaffFields';
import { useIcons } from '../../theme/LookContext';

function AddDialog({ onClose, onCreated }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [duplicate, setDuplicate] = useState(false);
  const { control, handleSubmit, setError, formState } = useForm({ defaultValues: { name: '', email: '', phone: '', role: 'teacher' } });
  const create = useSend((body) => api.post('/users', body), { invalidate: ['/users'] });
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
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="add-user" variant="contained" disabled={create.isPending}>
          {create.isPending ? t('common.saving') : t('common.add')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

export default function StaffPage() {
  const { t } = useTranslation();
  const I = useIcons();
  const [status, setStatus] = useState('active');
  const [text, setText] = useState('');
  const search = useDebounce(text.trim());
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState(null);
  const q = useGetPages('/users', { status, q: search || undefined });
  return (
    <>
      <PageHeader
        icon="staff"
        title={t('nav.staff')}
        actions={
          <Button variant="contained" startIcon={<I.addPerson />} onClick={() => setAdding(true)}>
            {t('staff.add')}
          </Button>
        }
      />
      <Tabs value={status} onChange={(_, v) => setStatus(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab value="active" label={t('staff.active')} />
        <Tab value="inactive" label={t('staff.inactive')} />
      </Tabs>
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
            <>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }} role="status">
                {t('staff.count', { count: meta.total })}
              </Typography>
              <Card>
                <List component="div" disablePadding>
                  {data.map((u) => (
                    <ListItemButton key={u.id} divider component={RouterLink} to={`/staff/${u.id}`} sx={{ gap: 1, py: 1.25 }}>
                      <ListItemAvatar>
                        <Avatar src={u.thumbUrl || undefined} alt="" slotProps={{ img: { loading: 'lazy' } }} sx={{ width: 44, height: 44 }}>
                          {initials(u.name)}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={u.name}
                        secondary={
                          <>
                            <Box component="span" sx={{ display: { xs: 'block', sm: 'none' }, color: u.role === 'teacher' ? undefined : 'primary.main' }}>
                              {t(`staff.roles.${u.role}`)}
                            </Box>
                            {u.phone || u.email}
                          </>
                        }
                        slotProps={{ primary: { sx: { fontWeight: 600, overflowWrap: 'anywhere' } }, secondary: { sx: { overflowWrap: 'anywhere' } } }}
                      />
                      <Chip
                        size="small"
                        color={u.role === 'teacher' ? 'default' : 'primary'}
                        variant="outlined"
                        label={t(`staff.roles.${u.role}`)}
                        sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
                      />
                    </ListItemButton>
                  ))}
                </List>
                <ShowMore q={q} />
              </Card>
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
