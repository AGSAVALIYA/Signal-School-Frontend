import { useState } from 'react';
import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useYear } from '../../app/YearContext';
import { EmptyState, Query } from '../../shared/components/ui';
import { Row, Rows, Section } from '../../shared/components/register';
import { useNotify } from '../../shared/hooks/useNotify';
import AddInline from './AddInline';
import { INV } from './shared';

function AddSection({ grades }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [gradeId, setGradeId] = useState('');
  const [missing, setMissing] = useState(false);
  const add = useSend((name) => api.post('/sections', { gradeId, name }), { invalidate: INV });
  const grade = grades.find((g) => g.id === gradeId);
  return (
    <Section form title={t('rollover.addClass')}>
      <Stack>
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
      </Stack>
    </Section>
  );
}

// The classes of the chosen year, one line each; a class opens with its teacher and subjects.
export default function SectionsTab({ onOpenGrades }) {
  const { t } = useTranslation();
  const { readOnly } = useYear();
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
    <Stack sx={{ gap: 3.5, maxWidth: 820 }}>
      <Query q={sections}>
        {({ data }) =>
          data.length ? (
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
      {!readOnly && levels && <AddSection grades={levels} />}
    </Stack>
  );
}
