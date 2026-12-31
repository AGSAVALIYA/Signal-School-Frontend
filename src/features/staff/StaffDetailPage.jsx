import { useState } from 'react';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { Alert, Box, Button, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useGetPages, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import Segments from '../../shared/components/Segments';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { EmptyState, PageHeader, Query, ShowMore } from '../../shared/components/ui';
import { BESIDE } from '../../shared/components/fields';
import { Row, Rows, Section } from '../../shared/components/pieces';
import { useSections } from '../../shared/components/SectionSelect';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { fmtDateTime } from '../../shared/utils/format';
import { auditDetail } from '../audit/detail';
import TempPasswordDialog from './TempPasswordDialog';
import StaffFields, { contactBody, logsIn, showStaffErrors, staffProblem } from './StaffFields';
import { can, roleName } from '../../shared/utils/permissions';
import { keyOf, roleBody } from './roles';
import TeacherReport from '../work/TeacherReport';
import { I } from '../../theme/icons';

const toForm = (u) => ({ name: u.name, phone: u.phone || '', email: u.email || '', username: u.username || '', role: keyOf(u) });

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
  // The API lets nobody touch the account of somebody who runs more of the school: an owner's only another owner.
  const roles = useGet(self ? null : '/roles').data?.data.roles;
  const theirs = roles?.find((r) => (u.staffRoleId ? r.id === u.staffRoleId : !r.id && r.role === u.role));
  const locked = !self && (theirs ? !theirs.mayGive : u.role === 'owner' && myRole !== 'owner');
  const submit = handleSubmit(async (values) => {
    setDuplicate(false);
    const wrong = staffProblem(values);
    if (wrong) return setError(wrong[0], { message: wrong[1] }, { shouldFocus: true });
    try {
      const { data } = await save.mutateAsync({ ...contactBody(values), ...(values.role !== keyOf(u) && roleBody(values.role)) });
      reset(toForm(data));
      if (self) refreshMe();
      // Who did not log in until now has no password yet.
      return notify.success(!logsIn(u) && logsIn(values) ? t('staff.nowLogin', { name: data.name }) : t('common.saved'));
    } catch (err) {
      const r = showStaffErrors(err, setError);
      setDuplicate(r.duplicate);
      return r.shown || notify.error(err);
    }
  });
  return (
    <>
      <Box component="form" onSubmit={submit} noValidate sx={{ display: 'grid', gap: 2, maxWidth: 680 }}>
        {locked && <Alert severity="info">{t('staff.ownerOnly')}</Alert>}
        {duplicate && <Alert severity="error">{t('staff.alreadyRegistered')}</Alert>}
        <StaffFields control={control} person={u} disabled={locked} self={self} />
        {logsIn(u) && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {!locked && !u.phone && !u.email && `${t('staff.addPhone')} `}
            {t('staff.lastLogin', { when: u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : t('staff.never') })}
          </Typography>
        )}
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
                {active && logsIn(u) && (
                  <Button
                    data-find="reset-password"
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
                      title: t(`staff.${active ? 'deactivate' : 'activate'}${logsIn(u) ? 'Confirm' : 'Support'}`, { name: u.name }),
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
      </Box>
      {temp && <TempPasswordDialog name={u.name} phone={u.phone} email={u.email} username={u.username} password={temp} onClose={() => setTemp(null)} />}
    </>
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
    <Section form title={t('staff.assignTitle')}>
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
          sx={{ minWidth: 110, minHeight: 54, mt: { sm: BESIDE.mt } }}
          onClick={async () =>
            // The class stays chosen: a teacher often gets several subjects of the same class.
            (await onAdd({ userId: u.id, classSectionId: section.id, role: form.role, subjectId: isSubject ? form.subjectId : null })) &&
            setForm({ ...NO_CLASS, classSectionId: section.id })
          }
        >
          {t('common.add')}
        </Button>
      </Stack>
    </Section>
  );
}

function Assignments({ u }) {
  const { t } = useTranslation();
  const run = useAction();
  const confirm = useConfirm();
  const { readOnly } = useYear();
  const q = useGet('/assignments', { userId: u.id });
  const inv = ['/assignments', '/sections', '/today'];
  const add = useSend((body) => api.post('/assignments', body), { invalidate: inv });
  const remove = useSend((id) => api.delete(`/assignments/${id}`), { invalidate: inv });
  const label = (a) => `${a.ClassSection?.name ?? ''}${a.Subject ? `, ${a.Subject.name}` : ''}`;
  return (
    <Query q={q}>
      {({ data }) => (
        <Stack sx={{ gap: 3, maxWidth: 820 }}>
          {!readOnly && <AssignForm u={u} given={data} pending={add.isPending} onAdd={(body) => run(() => add.mutateAsync(body), t('common.saved'))} />}
          {data.length ? (
            <Rows>
              {data.map((a) => (
                <Row key={a.id} title={label(a)} detail={t(`staff.assignmentRoles.${a.role}`)}>
                  {!readOnly && (
                    <IconButton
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
                  )}
                </Row>
              ))}
            </Rows>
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
          <Box sx={{ maxWidth: 820 }}>
            <Rows>
              {data.map((l) => (
                <Row
                  key={l.id}
                  title={t(`audit.actions.${l.action}`, { defaultValue: l.action })}
                  detail={[auditDetail(t, l), fmtDateTime(l.createdAt)].filter(Boolean).join(', ')}
                />
              ))}
            </Rows>
            <ShowMore q={q} />
          </Box>
        ) : (
          <EmptyState icon="audit" title={t('audit.none')} />
        )
      }
    </Query>
  );
}

const Work = ({ u }) => <TeacherReport userId={u.id} />;
const TABS = { profile: Profile, assignments: Assignments, work: Work, activity: Activity };

export default function StaffDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { access } = useAuth();
  const q = useGet(`/users/${id}`);
  return (
    <Query q={q}>
      {({ data: u }) => {
        const tabs = Object.keys(TABS).filter((k) => (k === 'assignments' ? logsIn(u) : k !== 'work' || (logsIn(u) && can(access, 'work.review'))));
        const tab = tabs.includes(params.get('tab')) ? params.get('tab') : 'profile';
        const Panel = TABS[tab];
        return (
          <>
            <div className="no-print">
              <PageHeader
                back="/staff"
                title={u.name}
                subtitle={[roleName(t, u), u.status !== 'active' && t(`staff.${u.status}`)].filter(Boolean).join(', ')}
              />
              <Segments
                aria-label={u.name}
                value={tab}
                onChange={(v) => setParams({ tab: v }, { replace: true })}
                items={tabs.map((k) => ({ value: k, label: t(`staff.tabs.${k}`) }))}
                sx={{ mb: 2.5 }}
              />
            </div>
            <Panel key={u.id} u={u} />
          </>
        );
      }}
    </Query>
  );
}
