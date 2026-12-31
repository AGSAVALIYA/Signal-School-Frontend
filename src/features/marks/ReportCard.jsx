import { Box, Grid, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { wholeYears } from '../../shared/components/ui';
import { Sheet, TableBox } from '../../shared/components/pieces';
import { fmtDate } from '../../shared/utils/format';
import { showResult } from './marks';

// Many families know only the year: "2018 (approximate)".
const bornOn = (t, { dob, estimatedBirthYear: year }) => (dob ? fmtDate(dob) : year && `${year} (${t('students.approx')})`);

// The subjects of a card. One term: grade, marks, remarks. The whole year: one column per term, and what they come to together.
function columnsOf(t, { terms, subjects }) {
  const remarks = { key: 'remarks', title: t('marks.remarks'), cell: (s) => s.remarks };
  if (!terms) {
    // A school that gives only marks, or only grades, has no empty column for the other.
    const [grades, marks] = [subjects.some((s) => s.grade), subjects.some((s) => s.marks !== null)];
    return [
      (grades || !marks) && { key: 'grade', title: t('marks.grade'), cell: (s) => <b>{s.grade || '–'}</b> },
      (marks || !grades) && { key: 'marks', title: t('marks.marks'), cell: (s) => showResult({ ...s, grade: null }) || '–', sum: true },
      remarks,
    ].filter(Boolean);
  }
  return [
    ...terms.map((term) => ({ key: term, title: t(`marks.terms.${term}`), cell: (s) => showResult(s.terms[term]) || '–', sum: terms.length === 1 })),
    terms.length > 1 && { key: 'sum', title: t('results.total'), cell: (s) => showResult({ ...s, grade: null }), sum: true },
    remarks,
  ].filter(Boolean);
}

// One printed page: what GET /report-cards/:id says about a child. The browser renders and prints every Indian script correctly.
export default function ReportCard({ data }) {
  const { t } = useTranslation();
  const columns = columnsOf(t, data);
  const { total } = data;
  return (
    <Sheet className="print-portrait print-page" aria-label={t('marks.reportCardOf', { name: data.student.name })}>
      <Stack direction="row" sx={{ gap: 2, alignItems: 'center', mb: 3 }}>
        {data.school.logoUrl && <Box component="img" src={data.school.logoUrl} alt="" sx={{ height: 64 }} />}
        <Box sx={{ flex: 1 }}>
          <Typography variant="h1" component="p">
            {data.school.name}
          </Typography>
          <Typography sx={{ color: 'text.secondary' }}>{data.school.address}</Typography>
        </Box>
      </Stack>
      <Typography variant="h2" gutterBottom sx={{ textAlign: 'center' }}>
        {t('marks.reportCard')}, {t(`marks.terms.${data.term}`)} {wholeYears(data.year.name)}
      </Typography>
      <Grid container spacing={2} sx={{ my: 2 }}>
        {[
          [t('students.fields.name'), data.student.name],
          [t('students.fields.class'), data.section],
          [t('students.fields.rollNumber'), data.rollNumber],
          [t('students.fields.grNumber'), data.student.grNumber],
          [t('students.fields.dob'), bornOn(t, data.student)],
          [t('students.fields.guardianName'), data.student.guardianName],
        ].map(([k, v]) => (
          <Grid size={{ xs: 6 }} key={k}>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {k}
            </Typography>
            <Typography sx={{ fontWeight: 600 }}>{v || '–'}</Typography>
          </Grid>
        ))}
      </Grid>
      <TableBox>
        <Table size="small" sx={{ '& th, & td': { px: { xs: 0.75, sm: 2 } }, '& .sum': { whiteSpace: 'nowrap' } }}>
          <TableHead>
            <TableRow>
              <TableCell>{t('marks.subject')}</TableCell>
              {columns.map((c) => (
                <TableCell key={c.key}>{c.title}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.subjects.map((s) => (
              <TableRow key={s.subject}>
                <TableCell>{s.subject}</TableCell>
                {columns.map((c) => (
                  <TableCell key={c.key} className={c.key === 'remarks' ? undefined : 'sum'} sx={{ overflowWrap: 'break-word' }}>
                    {c.cell(s)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {total && (
              <TableRow sx={{ '& > *': { fontWeight: 700 } }}>
                <TableCell>{t('results.total')}</TableCell>
                {columns.map((c) => (
                  <TableCell key={c.key} className="sum">
                    {c.sum && `${showResult(total)} (${total.percent}%)`}
                  </TableCell>
                ))}
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableBox>
      <Typography sx={{ mt: 3 }}>{data.attendance.total ? t('marks.attendanceLine', data.attendance) : t('students.noAttendance')}</Typography>
      <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 8, gap: 2 }}>
        <Typography>{t('marks.classTeacherSign')}</Typography>
        <Typography>{t('marks.principalSign')}</Typography>
        <Typography>{t('marks.parentSign')}</Typography>
      </Stack>
    </Sheet>
  );
}
