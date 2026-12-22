import { Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { Query } from '../../shared/components/ui';
import { Section } from '../../shared/components/register';
import { TERMS, showResult } from '../marks/marks';

// One line per subject, one column per term that has a result.
function Results({ reports }) {
  const { t } = useTranslation();
  const filled = reports.filter((r) => showResult(r));
  if (!filled.length) return null;
  const terms = TERMS.filter((term) => filled.some((r) => r.term === term));
  const subjects = [...new Set(filled.map((r) => r.subject))];
  return (
    <Table size="small" sx={{ mt: 1, '& th, & td': { px: 0.5 } }}>
      <TableHead>
        <TableRow>
          <TableCell>{t('marks.subject')}</TableCell>
          {terms.map((term) => (
            <TableCell key={term} align="right">
              {t(`marks.terms.${term}`)}
            </TableCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {subjects.map((subject) => (
          <TableRow key={subject}>
            <TableCell sx={{ overflowWrap: 'anywhere' }}>{subject}</TableCell>
            {terms.map((term) => (
              <TableCell key={term} align="right">
                {showResult(filled.find((r) => r.subject === subject && r.term === term)) || '–'}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// Every year at this school with its class, attendance and results; an old year can be opened from here.
export default function HistoryTab({ id, onOpenYear }) {
  const { t } = useTranslation();
  const q = useGet(`/students/${id}/history`);
  const { selected } = useYear();
  return (
    <Query q={q}>
      {({ data }) => (
        <Stack sx={{ gap: 3 }}>
          {data.map((h) => {
            const marked = h.present + h.absent + h.leave;
            return (
              <Section
                key={h.enrollmentId}
                title={`${h.yearName}, ${h.sectionName}`}
                note={t(`students.enrollmentStatus.${h.status}`)}
                action={
                  h.academicYearId !== selected?.id && (
                    <Button variant="outlined" onClick={() => onOpenYear(h.academicYearId)}>
                      {t('students.viewYear')}
                    </Button>
                  )
                }
              >
                <Typography>
                  {marked
                    ? t('students.historyAttendance', { present: h.present, total: marked, percent: Math.round((100 * h.present) / marked) })
                    : t('students.noAttendance')}
                </Typography>
                <Results reports={h.reports || []} />
              </Section>
            );
          })}
        </Stack>
      )}
    </Query>
  );
}
