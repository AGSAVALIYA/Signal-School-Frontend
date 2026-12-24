import { Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { TableBox } from '../../shared/components/pieces';
import { TERMS, showResult } from '../marks/marks';

// How a child did in one year (a row of /students/:id/history): the attendance, then one line per subject with one column
// per term that has a result, so that a teacher sees where the child gets better or falls behind.
export default function YearResults({ year }) {
  const { t } = useTranslation();
  const days = year.present + year.absent + year.leave;
  const filled = (year.reports ?? []).filter((r) => showResult(r));
  const terms = TERMS.filter((term) => filled.some((r) => r.term === term));
  const subjects = [...new Set(filled.map((r) => r.subject))];
  return (
    <>
      <Typography>
        {days
          ? t('students.historyAttendance', { present: year.present, total: days, percent: Math.round((100 * year.present) / days) })
          : t('students.noAttendance')}
      </Typography>
      {filled.length > 0 ? (
        <TableBox sx={{ mt: 1 }}>
          <Table size="small" sx={{ '& th, & td': { px: { xs: 1, sm: 2 } } }}>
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
        </TableBox>
      ) : (
        <Typography sx={{ color: 'text.secondary' }}>{t('students.noMarks')}</Typography>
      )}
    </>
  );
}
