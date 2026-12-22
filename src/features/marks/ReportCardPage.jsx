import { useParams, useSearchParams } from 'react-router';
import { Box, Button, Card, CardContent, Grid, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { EmptyState, PageHeader, Query, useTitle } from '../../shared/components/ui';
import { fmtDate } from '../../shared/utils/format';
import { useIcons } from '../../theme/LookContext';
import { TERMS } from './marks';

// Printable report card; the browser renders and prints every Indian script correctly.
export default function ReportCardPage() {
  const { t } = useTranslation();
  const I = useIcons();
  const { studentId } = useParams();
  const { selected } = useYear();
  const [params, setParams] = useSearchParams();
  const term = TERMS.includes(params.get('term')) ? params.get('term') : 'S1';
  const q = useGet(`/report-cards/${studentId}`, { term });
  const name = q.data?.data.student.name;
  // Also the file name when it is saved as PDF.
  useTitle(name ? `${t('marks.reportCard')} · ${name}` : t('marks.reportCard'));
  // The child was not in this school in the year that is open.
  const notHere = !q.data && q.error?.code === 'VALIDATION';
  return (
    <>
      <Box className="no-print">
        <PageHeader
          back
          title={t('marks.reportCard')}
          actions={
            <Button startIcon={<I.print />} variant="contained" disabled={!q.data} onClick={() => window.print()}>
              {t('common.print')}
            </Button>
          }
        />
        <TextField
          select
          label={t('marks.term')}
          value={term}
          onChange={(e) => setParams({ term: e.target.value }, { replace: true, preventScrollReset: true })}
          sx={{ mb: 2, maxWidth: { sm: 240 } }}
        >
          {TERMS.map((x) => (
            <MenuItem key={x} value={x}>
              {t(`marks.terms.${x}`)}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      {notHere ? (
        <EmptyState icon="marks" title={t('students.noClassThisYear', { year: selected?.name })} />
      ) : (
        <Query q={q}>
          {({ data }) => (
            <Card sx={{ maxWidth: 800, mx: 'auto' }} className="print-area print-portrait">
              <CardContent sx={{ p: { xs: 2, sm: 4 } }}>
                <Stack direction="row" sx={{ gap: 2, alignItems: 'center', mb: 3 }}>
                  {data.school.logoUrl && <Box component="img" src={data.school.logoUrl} alt="" sx={{ height: 64 }} />}
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="h1">{data.school.name}</Typography>
                    <Typography sx={{ color: 'text.secondary' }}>{data.school.address}</Typography>
                  </Box>
                </Stack>
                <Typography variant="h2" gutterBottom sx={{ textAlign: 'center' }}>
                  {t('marks.reportCard')} · {t(`marks.terms.${data.term}`)} · {data.year.name}
                </Typography>
                <Grid container spacing={2} sx={{ my: 2 }}>
                  {[
                    [t('students.fields.name'), data.student.name],
                    [t('students.fields.class'), data.section],
                    [t('students.fields.rollNumber'), data.rollNumber],
                    [t('students.fields.grNumber'), data.student.grNumber],
                    [t('students.fields.dob'), fmtDate(data.student.dob)],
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
                <Table size="small" sx={{ '& th, & td': { px: { xs: 0.75, sm: 2 } } }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('marks.subject')}</TableCell>
                      <TableCell>{t('marks.grade')}</TableCell>
                      <TableCell>{t('marks.marks')}</TableCell>
                      <TableCell>{t('marks.remarks')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.subjects.map((s) => (
                      <TableRow key={s.subject}>
                        <TableCell>{s.subject}</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>{s.grade || '–'}</TableCell>
                        <TableCell>{s.marks !== null ? `${Number(s.marks)}${s.maxMarks ? ` / ${Number(s.maxMarks)}` : ''}` : '–'}</TableCell>
                        <TableCell sx={{ overflowWrap: 'anywhere' }}>{s.remarks}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <Typography sx={{ mt: 3 }}>{data.attendance.total ? t('marks.attendanceLine', data.attendance) : t('students.noAttendance')}</Typography>
                <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 8, gap: 2 }}>
                  <Typography>{t('marks.classTeacherSign')}</Typography>
                  <Typography>{t('marks.principalSign')}</Typography>
                  <Typography>{t('marks.parentSign')}</Typography>
                </Stack>
              </CardContent>
            </Card>
          )}
        </Query>
      )}
    </>
  );
}
