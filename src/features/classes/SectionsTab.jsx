import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, Button, Card, CardContent, Chip, Grid, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useYear } from '../../app/YearContext';
import { EmptyState, Query } from '../../shared/components/ui';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useIcons } from '../../theme/LookContext';
import AddInline from './AddInline';
import NameDialog from './NameDialog';
import { INV } from './shared';

function ClassTeacher({ s, teachers, readOnly }) {
  const { t } = useTranslation();
  const run = useAction();
  const set = useSend((userId) => api.post('/assignments', { userId, classSectionId: s.id, role: 'class_teacher' }), { invalidate: INV });
  const clear = useSend((id) => api.delete(`/assignments/${id}`), { invalidate: INV });
  // Somebody made inactive, or no longer a teacher, still has the class until it is given to somebody else.
  const options = s.classTeacher && !teachers.some((u) => u.id === s.classTeacher.id) ? [s.classTeacher, ...teachers] : teachers;
  const change = (e) => {
    const assignment = s.TeacherAssignments.find((a) => a.role === 'class_teacher');
    if (e.target.value) run(() => set.mutateAsync(Number(e.target.value)), t('common.saved'));
    else if (assignment) run(() => clear.mutateAsync(assignment.id), t('common.saved'));
  };
  return (
    <TextField
      select
      size="small"
      label={t('classes.classTeacher')}
      value={s.classTeacher?.id ?? ''}
      disabled={readOnly || set.isPending || clear.isPending}
      onChange={change}
      helperText={!readOnly && !options.length ? t('classes.noTeachersHint') : undefined}
      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
    >
      <MenuItem value="">{t('classes.noClassTeacher')}</MenuItem>
      {options.map((u) => (
        <MenuItem key={u.id} value={u.id}>
          {u.name}
        </MenuItem>
      ))}
    </TextField>
  );
}

function Subjects({ s, readOnly }) {
  const { t } = useTranslation();
  const run = useAction();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null);
  // "Marathi, Hindi, Maths" adds three subjects; names the class already has are skipped.
  const add = useSend(
    async (text) => {
      const names = [...new Set(text.split(/[,\n]/).map((x) => x.trim()))].filter((n) => n && !s.Subjects.some((x) => x.name === n));
      if (!names.length) throw Object.assign(new Error('duplicate'), { code: 'DUPLICATE' });
      for (const name of names)
        await api.post('/subjects', { classSectionId: s.id, name }).catch((err) => {
          if (err.code !== 'DUPLICATE') throw err; // added by an earlier try that lost its connection
        });
    },
    { invalidate: INV },
  );
  const rename = useSend(({ id, name }) => api.patch(`/subjects/${id}`, { name }), { invalidate: [...INV, '/syllabus'] });
  const remove = useSend((id) => api.delete(`/subjects/${id}`), { invalidate: INV });
  return (
    <Box>
      <Typography variant="body2" gutterBottom sx={{ color: 'text.secondary' }}>
        {t('classes.subjects')}
      </Typography>
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
        {s.Subjects.map((sub) => (
          <Chip
            key={sub.id}
            label={sub.name}
            sx={{ minHeight: 40 }}
            {...(!readOnly && {
              onClick: () => setEditing(sub),
              onDelete: async () =>
                (await confirm({
                  title: t('classes.deleteSubject', { name: `${sub.name} (${s.name})` }),
                  text: t('classes.deleteSubjectText'),
                  danger: true,
                  confirmLabel: t('common.delete'),
                })) && run(() => remove.mutateAsync(sub.id), t('common.saved')),
            })}
          />
        ))}
        {!s.Subjects.length && <Typography sx={{ color: 'text.secondary' }}>{t('classes.noSubjects')}</Typography>}
      </Stack>
      {!readOnly && <AddInline label={t('classes.subjectName')} helperText={t('classes.subjectHint')} onAdd={add.mutateAsync} />}
      {editing && (
        <NameDialog
          title={t('classes.renameOf', { name: editing.name })}
          name={editing.name}
          onClose={() => setEditing(null)}
          onSave={(name) => rename.mutateAsync({ id: editing.id, name })}
        />
      )}
    </Box>
  );
}

function SectionCard({ s, teachers, readOnly }) {
  const { t } = useTranslation();
  const I = useIcons();
  const navigate = useNavigate();
  const run = useAction();
  const confirm = useConfirm();
  const [renaming, setRenaming] = useState(false);
  const rename = useSend((name) => api.patch(`/sections/${s.id}`, { name }), { invalidate: INV });
  const remove = useSend(() => api.delete(`/sections/${s.id}`), { invalidate: INV });
  const onDelete = async () => {
    // A class with children cannot be deleted: say so before trying, and lead to the children.
    if (s.studentCount) {
      const show = await confirm({
        title: t('classes.moveFirst', { name: s.name }),
        text: t('classes.sectionInUse', { count: s.studentCount }),
        confirmLabel: t('classes.showStudents'),
        cancelLabel: t('common.close'),
      });
      if (show) navigate(`/students?sectionId=${s.id}`);
      return;
    }
    const ok = await confirm({
      title: t('classes.deleteSection', { name: s.name }),
      text: t('classes.deleteSectionText'),
      danger: true,
      confirmLabel: t('common.delete'),
    });
    if (ok) run(() => remove.mutateAsync(), t('common.saved'));
  };
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ display: 'grid', gap: 2 }}>
        <Stack direction="row" sx={{ gap: 0.5, alignItems: 'center' }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h3" component="h2" sx={{ overflowWrap: 'anywhere' }}>
              {s.name}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {s.Grade?.name} · {t('classes.studentCount', { count: s.studentCount })}
            </Typography>
          </Box>
          {!readOnly && (
            <>
              <IconButton aria-label={t('classes.renameOf', { name: s.name })} onClick={() => setRenaming(true)}>
                <I.edit />
              </IconButton>
              <IconButton aria-label={`${t('common.delete')}: ${s.name}`} disabled={remove.isPending} onClick={onDelete}>
                <I.delete />
              </IconButton>
            </>
          )}
        </Stack>
        <ClassTeacher s={s} teachers={teachers} readOnly={readOnly} />
        <Subjects s={s} readOnly={readOnly} />
      </CardContent>
      {renaming && (
        <NameDialog title={t('classes.renameOf', { name: s.name })} name={s.name} onClose={() => setRenaming(false)} onSave={(n) => rename.mutateAsync(n)} />
      )}
    </Card>
  );
}

function AddSection({ grades }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [gradeId, setGradeId] = useState('');
  const [missing, setMissing] = useState(false);
  const add = useSend((name) => api.post('/sections', { gradeId, name }), { invalidate: INV });
  const grade = grades.find((g) => g.id === gradeId);
  return (
    <Card sx={{ p: 2 }}>
      <AddInline
        label={t('classes.sectionName')}
        suggestion={grade ? `${grade.name} ` : ''}
        check={() => {
          setMissing(!gradeId);
          return !gradeId;
        }}
        onAdd={async (name) => {
          await add.mutateAsync(name);
          notify.success(t('common.saved'));
        }}
      >
        <TextField
          select
          size="small"
          label={t('classes.grade')}
          value={gradeId}
          onChange={(e) => {
            setGradeId(e.target.value);
            setMissing(false);
          }}
          error={missing}
          helperText={missing ? t('classes.chooseGrade') : undefined}
          sx={{ flex: '1 1 160px' }}
        >
          {grades.map((g) => (
            <MenuItem key={g.id} value={g.id}>
              {g.name}
            </MenuItem>
          ))}
        </TextField>
      </AddInline>
    </Card>
  );
}

// The classes of the chosen year: name, class teacher and subjects.
export default function SectionsTab({ onOpenGrades }) {
  const { t } = useTranslation();
  const { readOnly } = useYear();
  const sections = useGet('/sections');
  const grades = useGet('/grades');
  const teachers = useGet('/users', { role: 'teacher', status: 'active' });
  const levels = grades.data?.data;
  if (levels && !levels.length)
    return (
      <EmptyState
        icon="classes"
        title={t('classes.noGrades')}
        text={t('classes.noGradesText')}
        action={
          <Button variant="contained" onClick={onOpenGrades}>
            {t('classes.addGrades')}
          </Button>
        }
      />
    );
  return (
    <Stack sx={{ gap: 2 }}>
      {!readOnly && levels && <AddSection grades={levels} />}
      <Query q={sections}>
        {({ data }) =>
          data.length ? (
            <>
              {!readOnly && data.some((s) => s.Subjects.length > 0) && (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('classes.subjectTapHint')}
                </Typography>
              )}
              <Grid container spacing={2}>
                {data.map((s) => (
                  <Grid size={{ xs: 12, md: 6 }} key={s.id}>
                    <SectionCard s={s} teachers={teachers.data?.data || []} readOnly={readOnly} />
                  </Grid>
                ))}
              </Grid>
            </>
          ) : (
            <EmptyState icon="classes" title={t('classes.noSections')} text={readOnly ? undefined : t('classes.noSectionsText')} />
          )
        }
      </Query>
    </Stack>
  );
}
