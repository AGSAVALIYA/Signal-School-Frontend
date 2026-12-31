import { useState } from 'react';
import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useYear } from '../../app/YearContext';
import { EmptyState, Query } from '../../shared/components/ui';
import { Row, Rows, Section } from '../../shared/components/pieces';
import DataTable from '../../shared/components/DataTable';
import useDesktop from '../../shared/hooks/useDesktop';
import { useNotify } from '../../shared/hooks/useNotify';
import AddInline from './AddInline';
import { INV, nearestClass } from './shared';

// `classes`: those of the year, whose subjects and plan the new one can take over.
function AddSection({ grades, classes }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [gradeId, setGradeId] = useState('');
  const [chosen, setChosen] = useState(null); // null: what is suggested for the level, '': none
  const [missing, setMissing] = useState(false);
  const known = classes.filter((s) => s.Subjects.length);
  const likeId = chosen ?? (gradeId && nearestClass(gradeId, known, grades)?.id) ?? '';
  const add = useSend((name) => api.post('/sections', { gradeId, name, likeId: likeId || null }), { invalidate: INV });
  const grade = grades.find((g) => g.id === gradeId);
  return (
    <Section form title={t('classes.addSection')}>
      <Stack data-find="add-class">
        <AddInline
          label={t('classes.sectionName')}
          placeholder={t('classes.sectionExample')}
          suggestion={grade ? `${grade.name} ` : ''}
          check={() => {
            setMissing(!gradeId);
            return !gradeId;
          }}
          onAdd={async (name) => {
            await add.mutateAsync(name);
            notify.success(t('common.saved'));
          }}
          more={
            gradeId &&
            known.length > 0 && (
              <TextField
                select
                size="small"
                label={t('classes.like')}
                value={likeId}
                onChange={(e) => setChosen(e.target.value)}
                helperText={likeId ? t('classes.likeHelp') : undefined}
                slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
                sx={{ flex: { xs: '1 1 100%', sm: '1 1 220px' } }}
              >
                <MenuItem value="">{t('classes.likeNone')}</MenuItem>
                {known.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.name}
                  </MenuItem>
                ))}
              </TextField>
            )
          }
        >
          <TextField
            select
            size="small"
            label={t('classes.grade')}
            value={gradeId}
            onChange={(e) => {
              setGradeId(e.target.value);
              setChosen(null);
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
      </Stack>
    </Section>
  );
}

// The classes of the chosen year, one line each (a table on a computer); a class opens with its teacher and subjects.
export default function SectionsTab({ onOpenGrades }) {
  const { t } = useTranslation();
  const { readOnly } = useYear();
  const desktop = useDesktop();
  const sections = useGet('/sections');
  const grades = useGet('/grades');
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
    <Stack sx={{ gap: 3.5 }}>
      <Query q={sections}>
        {({ data }) =>
          data.length && desktop ? (
            <DataTable
              label={t('classes.tabs.sections')}
              rows={data}
              to={(s) => `/classes/${s.id}`}
              wait={(s) => !s.classTeacher && !readOnly}
              columns={[
                { key: 'name', title: t('students.fields.class'), cell: (s) => s.name },
                { key: 'teacher', title: t('staff.assignmentRoles.class_teacher'), cell: (s) => s.classTeacher?.name ?? t('classes.noClassTeacher') },
                { key: 'subjects', title: t('classes.subjects'), num: true, short: true, cell: (s) => s.Subjects.length },
                { key: 'children', title: t('nav.students'), num: true, short: true, cell: (s) => s.studentCount },
              ]}
            />
          ) : data.length ? (
            <Rows>
              {data.map((s) => (
                <Row
                  key={s.id}
                  to={`/classes/${s.id}`}
                  title={s.name}
                  wait={!s.classTeacher && !readOnly}
                  detail={[s.classTeacher?.name ?? t('classes.noClassTeacher'), t('classes.subjectCount', { count: s.Subjects.length })].join(', ')}
                  end={t('classes.studentCount', { count: s.studentCount })}
                />
              ))}
            </Rows>
          ) : (
            <div>
              <Typography variant="h2">{t('classes.noSections')}</Typography>
              {!readOnly && <Typography sx={{ color: 'text.secondary' }}>{t('classes.noSectionsText')}</Typography>}
            </div>
          )
        }
      </Query>
      {!readOnly && levels && <AddSection grades={levels} classes={sections.data?.data ?? []} />}
    </Stack>
  );
}
