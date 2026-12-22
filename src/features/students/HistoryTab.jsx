import { Button, Card, CardContent, Chip, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { Query } from '../../shared/components/ui';
import { TERMS, showResult } from '../marks/marks';
import MonthAttendance from './MonthAttendance';

// One line per subject, one column per term that has a result.
function Results({ reports }) {
  const { t } = useTranslation();
  const filled = reports.filter((r) => showResult(r));
  if (!filled.length) return null;
  const terms = TERMS.filter((term) => filled.some((r) => r.term === term));
  const subjects = [...new Set(filled.map((r) => r.subject))];
  return (
    <Table size="small" sx={{ mt: 1.5, '& th, & td': { px: 1 } }}>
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

// "Past years": which days the child came, then every year with its class, attendance and results.
export default function HistoryTab({ id, onOpenYear }) {
  const { t } = useTranslation();
  const q = useGet(`/students/${id}/history`);
  const { selected } = useYear();
  return (
    <Query q={q}>
      {({ data }) => (
        <Stack sx={{ gap: 2 }}>
          <MonthAttendance key={selected?.id} studentId={id} enrollments={data} />
          {data.map((h) => {
            const marked = h.present + h.absent + h.leave;
            return (
              <Card key={h.enrollmentId}>
                <CardContent>
                  <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    <Typography variant="h3">
                      {h.yearName} · {h.sectionName}
                    </Typography>
                    <Chip label={t(`students.enrollmentStatus.${h.status}`)} />
                  </Stack>
                  <Typography sx={{ mt: 1 }}>
                    {marked
                      ? t('students.historyAttendance', { present: h.present, total: marked, percent: Math.round((100 * h.present) / marked) })
                      : t('students.noAttendance')}
                  </Typography>
                  <Results reports={h.reports || []} />
                  {h.academicYearId !== selected?.id && (
                    <Button variant="outlined" sx={{ mt: 2 }} onClick={() => onOpenYear(h.academicYearId)}>
                      {t('students.viewYear')}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}
    </Query>
  );
}
