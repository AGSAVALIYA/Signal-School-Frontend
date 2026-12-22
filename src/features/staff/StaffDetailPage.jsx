import { useState } from 'react';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useGetPages, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { EmptyState, PageHeader, Query, SectionTitle, ShowMore } from '../../shared/components/ui';
import { useSections } from '../../shared/components/SectionSelect';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { fmtDateTime } from '../../shared/utils/format';
import TempPasswordDialog from './TempPasswordDialog';
import StaffFields, { contactBody, showStaffErrors } from './StaffFields';
import { useIcons } from '../../theme/LookContext';

const toForm = (u) => ({ name: u.name, phone: u.phone || '', email: u.email || '', role: u.role });

function Profile({ u }) {
  const { t } = useTranslation();
  const { role: myRole, me, refreshMe } = useAuth();
  const run = useAction();
  const notify = useNotify();
  const confirm = useConfirm();
  const [temp, setTemp] = useState(null);
  const [duplicate, setDuplicate] = useState(false);
  // Follows the server until something is typed; what was typed survives a background refresh.
  const { control, handleSubmit, setError, reset, formState } = useForm({ values: toForm(u), resetOptions: { keepDirtyValues: true } });
  const { isDirty } = formState;
  useUnsaved(isDirty);
  const inv = ['/users'];
  const save = useSend((body) => api.patch(`/users/${u.id}`, body), { invalidate: inv });
  const resetPassword = useSend(() => api.post(`/users/${u.id}/reset-password`), { invalidate: inv });
  const toggle = useSend(() => api.post(`/users/${u.id}/${u.status === 'active' ? 'deactivate' : 'activate'}`), { invalidate: inv });
  const self = u.id === me.id;
  const active = u.status === 'active';
  // The API lets only an owner touch another owner's account.
  const locked = u.role === 'owner' && myRole !== 'owner';
  const submit = handleSubmit(async (values) => {
    setDuplicate(false);
    if (!values.name.trim()) return setError('name', { message: 'REQUIRED' }, { shouldFocus: true });
    if (!values.phone.trim() && !values.email.trim()) return setError('phone', { message: 'REQUIRED' }, { shouldFocus: true });
    try {
      const { data } = await save.mutateAsync({ ...contactBody(values), ...(values.role !== u.role && { role: values.role }) });
      reset(toForm(data));
      if (self) refreshMe();
      return notify.success(t('common.saved'));
    } catch (err) {
      const r = showStaffErrors(err, setError);
      setDuplicate(r.duplicate);
      return r.shown || notify.error(err);
    }
  });
  return (
    <Card sx={{ maxWidth: 680 }}>
      <CardContent component="form" onSubmit={submit} noValidate sx={{ display: 'grid', gap: 2 }}>
        {locked && <Alert severity="info">{t('staff.ownerOnly')}</Alert>}
        {duplicate && <Alert severity="error">{t('staff.alreadyRegistered')}</Alert>}
        <StaffFields control={control} disabled={locked} self={self} />
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('staff.lastLogin', { when: u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : t('staff.never') })}
        </Typography>
        {!locked && (
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
            <Button type="submit" variant="contained" disabled={!isDirty || save.isPending}>
              {save.isPending ? t('common.saving') : t('common.save')}
            </Button>
            {self ? (
              <Button component={RouterLink} to="/me">
                {t('staff.ownPassword')}
              </Button>
            ) : (
              <>
                {active && (
                  <Button
                    disabled={resetPassword.isPending}
                    onClick={async () => {
                      if (
                        !(await confirm({
                          title: t('staff.resetConfirm', { name: u.name }),
                          text: t('staff.resetText'),
                          confirmLabel: t('staff.resetPassword'),
                        }))
                      )
                        return;
                      const r = await run(() => resetPassword.mutateAsync());
                      if (r) setTemp(r.data.tempPassword);
                    }}
                  >
                    {t('staff.resetPassword')}
                  </Button>
                )}
                <Button
                  color={active ? 'error' : 'success'}
                  disabled={toggle.isPending}
                  onClick={async () =>
                    (await confirm({
                      title: t(active ? 'staff.deactivateConfirm' : 'staff.activateConfirm', { name: u.name }),
                      danger: active,
                      confirmLabel: t(active ? 'staff.deactivate' : 'staff.activate'),
                    })) && run(() => toggle.mutateAsync(), t('common.saved'))
                  }
                >
                  {active ? t('staff.deactivate') : t('staff.activate')}
                </Button>
              </>
            )}
          </Stack>
        )}
      </CardContent>
      {temp && <TempPasswordDialog name={u.name} phone={u.phone} email={u.email} password={temp} onClose={() => setTemp(null)} />}
    </Card>
  );
}

const NO_CLASS = { classSectionId: '', subjectId: '', role: 'subject_teacher' };

function AssignForm({ u, given, onAdd, pending }) {
  const { t } = useTranslation();
  const { sections } = useSections();
  const [form, setForm] = useState(NO_CLASS);
  const section = sections.find((s) => s.id === form.classSectionId);
  const subjects = (section?.Subjects || []).filter((s) => !given.some((a) => a.subjectId === s.id));
  const isSubject = form.role === 'subject_teacher';
  const replaces = !isSubject && section?.classTeacher && section.classTeacher.id !== u.id ? section.classTeacher.name : null;
  const already = !isSubject && section?.classTeacher?.id === u.id;
  return (
    <Card sx={{ p: 2 }}>
      <SectionTitle>{t('staff.assignTitle')}</SectionTitle>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 2, alignItems: { sm: 'flex-start' } }}>
        <TextField
          select
          label={t('students.fields.class')}
          value={form.classSectionId}
          onChange={(e) => setForm({ ...form, classSectionId: e.target.value, subjectId: '' })}
        >
          {sections.map((s) => (
            <MenuItem key={s.id} value={s.id}>
              {s.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label={t('staff.assignmentRole')}
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          helperText={replaces ? t('staff.replacesTeacher', { name: replaces }) : undefined}
        >
          {['class_teacher', 'subject_teacher'].map((r) => (
            <MenuItem key={r} value={r}>
              {t(`staff.assignmentRoles.${r}`)}
            </MenuItem>
          ))}
        </TextField>
        {isSubject && (
          <TextField
            select
            label={t('marks.subject')}
            value={form.subjectId}
            disabled={!section || !subjects.length}
            helperText={section && !subjects.length ? t('staff.noSubjects') : undefined}
            onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
          >
            {subjects.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name}
              </MenuItem>
            ))}
          </TextField>
        )}
        <Button
          variant="contained"
          disabled={pending || !section || already || (isSubject && !form.subjectId)}
          sx={{ minWidth: 110, minHeight: { sm: 56 } }}
          onClick={async () =>
            // The class stays chosen: a teacher often gets several subjects of the same class.
            (await onAdd({ userId: u.id, classSectionId: section.id, role: form.role, subjectId: isSubject ? form.subjectId : null })) &&
            setForm({ ...NO_CLASS, classSectionId: section.id })
          }
        >
          {t('common.add')}
        </Button>
      </Stack>
    </Card>
  );
}

function Assignments({ u }) {
  const { t } = useTranslation();
  const I = useIcons();
  const run = useAction();
  const confirm = useConfirm();
  const { readOnly } = useYear();
  const q = useGet('/assignments', { userId: u.id });
  const inv = ['/assignments', '/sections', '/today'];
  const add = useSend((body) => api.post('/assignments', body), { invalidate: inv });
  const remove = useSend((id) => api.delete(`/assignments/${id}`), { invalidate: inv });
  const label = (a) => `${a.ClassSection?.name ?? ''}${a.Subject ? ` · ${a.Subject.name}` : ''}`;
  return (
    <Query q={q}>
      {({ data }) => (
        <Stack sx={{ gap: 2 }}>
          {!readOnly && <AssignForm u={u} given={data} pending={add.isPending} onAdd={(body) => run(() => add.mutateAsync(body), t('common.saved'))} />}
          {data.length ? (
            <Card>
              <List disablePadding>
                {data.map((a) => (
                  <ListItem
                    key={a.id}
                    divider
                    secondaryAction={
                      !readOnly && (
                        <IconButton
                          edge="end"
                          aria-label={`${t('staff.remove')}: ${label(a)}`}
                          disabled={remove.isPending}
                          onClick={async () =>
                            (await confirm({
                              title: t('staff.removeAssignment', { name: u.name, class: label(a) }),
                              text: t('staff.removeAssignmentText'),
                              danger: true,
                              confirmLabel: t('staff.remove'),
                            })) && run(() => remove.mutateAsync(a.id), t('common.saved'))
                          }
                        >
                          <I.delete />
                        </IconButton>
                      )
                    }
                  >
                    <ListItemText primary={label(a)} secondary={t(`staff.assignmentRoles.${a.role}`)} />
                  </ListItem>
                ))}
              </List>
            </Card>
          ) : (
            <EmptyState icon="classes" title={t('staff.noAssignments')} text={readOnly ? undefined : t('staff.noAssignmentsText')} />
          )}
        </Stack>
      )}
    </Query>
  );
}

function Activity({ u }) {
  const { t } = useTranslation();
  const q = useGetPages(`/users/${u.id}/activity`);
  return (
    <Query q={q}>
      {({ data }) =>
        data.length ? (
          <Card>
            <List disablePadding>
              {data.map((l) => (
                <ListItem key={l.id} divider>
                  <ListItemText
                    primary={t(`audit.actions.${l.action}`, { defaultValue: l.action })}
                    secondary={`${fmtDateTime(l.createdAt)}${l.summary ? ` · ${l.summary}` : ''}`}
                    slotProps={{ secondary: { sx: { overflowWrap: 'anywhere' } } }}
                  />
                </ListItem>
              ))}
            </List>
            <ShowMore q={q} />
          </Card>
        ) : (
          <EmptyState icon="audit" title={t('audit.none')} />
        )
      }
    </Query>
  );
}

const TABS = { profile: Profile, assignments: Assignments, activity: Activity };

export default function StaffDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = TABS[params.get('tab')] ? params.get('tab') : 'profile';
  const Panel = TABS[tab];
  const q = useGet(`/users/${id}`);
  return (
    <Query q={q}>
      {({ data: u }) => (
        <>
          <PageHeader back="/staff" title={u.name} actions={<Chip label={`${t(`staff.roles.${u.role}`)} · ${t(`staff.${u.status}`)}`} />} />
          <Tabs value={tab} onChange={(_, v) => setParams({ tab: v }, { replace: true })} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
            {Object.keys(TABS).map((k) => (
              <Tab key={k} value={k} label={t(`staff.tabs.${k}`)} />
            ))}
          </Tabs>
          <Panel key={u.id} u={u} />
        </>
      )}
    </Query>
  );
}
