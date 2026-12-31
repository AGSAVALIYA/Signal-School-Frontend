import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Button, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useYear } from '../../app/YearContext';
import { EmptyState, PageHeader, Query } from '../../shared/components/ui';
import { Row, Rows, Section } from '../../shared/components/pieces';
import { useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { I } from '../../theme/icons';
import AddInline from './AddInline';
import NameDialog from './NameDialog';
import RollNumbersDialog from '../students/RollNumbersDialog';
import { INV } from './shared';

function ClassTeacher({ s, readOnly }) {
  const { t } = useTranslation();
  const run = useAction();
  const list = useGet('/users', { role: 'teacher', status: 'active' });
  const teachers = list.data?.data ?? [];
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
      label={t('classes.classTeacher')}
      value={s.classTeacher?.id ?? ''}
      disabled={readOnly || set.isPending || clear.isPending}
      onChange={change}
      helperText={!readOnly && list.data && !options.length ? t('classes.noTeachersHint') : undefined}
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
  const askRemove = async (sub) =>
    (await confirm({
      title: t('classes.deleteSubject', { name: `${sub.name} (${s.name})` }),
      text: t('classes.deleteSubjectText'),
      danger: true,
      confirmLabel: t('common.delete'),
    })) && run(() => remove.mutateAsync(sub.id), t('common.saved'));
  return (
    <Section title={t('classes.subjects')}>
      {s.Subjects.length ? (
        <Rows>
          {s.Subjects.map((sub) => (
            <Row key={sub.id} title={sub.name}>
              {!readOnly && (
                <span>
                  <IconButton aria-label={t('classes.renameOf', { name: sub.name })} onClick={() => setEditing(sub)}>
                    <I.edit />
                  </IconButton>
                  <IconButton aria-label={`${t('common.delete')}: ${sub.name}`} disabled={remove.isPending} onClick={() => askRemove(sub)}>
                    <I.delete />
                  </IconButton>
                </span>
              )}
            </Row>
          ))}
        </Rows>
      ) : (
        <Typography sx={{ color: 'text.secondary' }}>{t('classes.noSubjects')}</Typography>
      )}
      {!readOnly && (
        <Stack sx={{ mt: 2 }}>
          <AddInline label={t('classes.subjectName')} helperText={t('classes.subjectHint')} onAdd={add.mutateAsync} />
        </Stack>
      )}
      {editing && (
        <NameDialog
          title={t('classes.renameOf', { name: editing.name })}
          name={editing.name}
          onClose={() => setEditing(null)}
          onSave={(name) => rename.mutateAsync({ id: editing.id, name })}
        />
      )}
    </Section>
  );
}

function ClassDetails({ s, readOnly }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const run = useAction();
  const confirm = useConfirm();
  const [renaming, setRenaming] = useState(false);
  const [numbering, setNumbering] = useState(false);
  const rename = useSend((name) => api.patch(`/sections/${s.id}`, { name }), { invalidate: INV });
  const remove = useSend(
    async () => {
      await api.delete(`/sections/${s.id}`);
      navigate('/classes', { replace: true }); // before the lists are read again: this page has no class any more
    },
    { invalidate: INV },
  );
  const children = `/students?sectionId=${s.id}`;
  const onDelete = async () => {
    // A class with children cannot be deleted: say so before trying, and lead to the children.
    if (s.studentCount) {
      const show = await confirm({
        title: t('classes.moveFirst', { name: s.name }),
        text: t('classes.sectionInUse', { count: s.studentCount }),
        confirmLabel: t('classes.showStudents'),
        cancelLabel: t('common.close'),
      });
      if (show) navigate(children);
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
    <>
      <PageHeader
        back="/classes"
        title={s.name}
        subtitle={s.Grade?.name}
        aside={
          !readOnly && (
            <IconButton color="primary" aria-label={t('classes.renameOf', { name: s.name })} onClick={() => setRenaming(true)}>
              <I.edit />
            </IconButton>
          )
        }
      />
      <Stack sx={{ gap: 3.5, maxWidth: 640 }}>
        <ClassTeacher s={s} readOnly={readOnly} />
        <Rows>
          <Row to={children} icon="students" title={t('today.childrenIn', { name: s.name })} detail={t('classes.studentCount', { count: s.studentCount })} />
          <Row to={`/marks/results?sectionId=${s.id}`} icon="marks" title={t('nav.results')} detail={t('nav.hints.results')} />
          {!readOnly && s.studentCount > 0 && <Row onClick={() => setNumbering(true)} icon="numbers" title={t('rolls.button')} detail={t('rolls.hint')} />}
        </Rows>
        <Subjects s={s} readOnly={readOnly} />
        {!readOnly && (
          <Button color="error" disabled={remove.isPending} onClick={onDelete} sx={{ alignSelf: 'flex-start', ml: -1 }}>
            {t('classes.removeSection')}
          </Button>
        )}
      </Stack>
      {numbering && <RollNumbersDialog section={s} onClose={() => setNumbering(false)} />}
      {renaming && (
        <NameDialog title={t('classes.renameOf', { name: s.name })} name={s.name} onClose={() => setRenaming(false)} onSave={(n) => rename.mutateAsync(n)} />
      )}
    </>
  );
}

// One class of the chosen year: its name, class teacher, children and subjects.
export default function SectionPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { readOnly } = useYear();
  const q = useGet('/sections');
  return (
    <Query q={q}>
      {({ data }) => {
        const s = data.find((x) => x.id === Number(id));
        return s ? (
          <ClassDetails key={s.id} s={s} readOnly={readOnly} />
        ) : (
          <>
            <PageHeader back="/classes" title={t('nav.classesSubjects')} />
            <EmptyState icon="classes" title={t('errors.NOT_FOUND')} />
          </>
        );
      }}
    </Query>
  );
}
