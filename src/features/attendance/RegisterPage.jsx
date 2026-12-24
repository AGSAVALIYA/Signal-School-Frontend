import dayjs from 'dayjs';
import { useSearchParams } from 'react-router';
import { Alert, Box, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { api } from '../../api/client';
import { EmptyState, Loading, PageHeader, Query } from '../../shared/components/ui';
import { TableBox } from '../../shared/components/pieces';
import SectionSelect, { useSections } from '../../shared/components/SectionSelect';
import { useYear } from '../../app/YearContext';
import { monthISO } from '../../shared/utils/format';
import { useAction } from '../../shared/hooks/useNotify';
import { I } from '../../theme/icons';
import useMyClasses from '../students/useMyClasses';

const monthName = (month) => dayjs(`${month}-01`).format('MMMM YYYY');

// Monthly register (students × days). Printing uses the browser, so every script prints correctly.
export default function RegisterPage() {
  const { t } = useTranslation();
  const { sections, isLoading } = useSections();
  const { mine, loading: mineLoading } = useMyClasses();
  const sectionsLoading = isLoading || mineLoading;
  // Class and month live in the address, so Back and a shared link show the same register.
  const [params, setParams] = useSearchParams();
  const set = (key, value) => setParams((p) => (p.set(key, value), p), { replace: true });
  const month = /^\d{4}-\d{2}$/.test(params.get('month')) ? params.get('month') : monthISO();
  // Teachers start on their own class.
  const section = Number(params.get('section')) || (sectionsLoading ? null : (sections.find((s) => mine(s.id)) ?? sections[0])?.id);
  const run = useAction();
  const { selected } = useYear();
  const [from, to] = [selected?.startDate.slice(0, 7), selected?.endDate.slice(0, 7)];
  const outside = Boolean(selected) && (month < from || month > to);
  const q = useGet(section && !outside ? '/attendance/register' : null, { sectionId: section, month });
  return (
    <>
      <PageHeader
        title={t('attendance.registerTitle')}
        back="/attendance"
        actions={
          <>
            <Button startIcon={<I.print />} onClick={() => window.print()} variant="tonal" className="no-print">
              {t('common.print')}
            </Button>
            <Button
              startIcon={<I.download />}
              variant="tonal"
              className="no-print"
              onClick={() => run(() => api.download('/attendance/register', { sectionId: section, month, format: 'xlsx' }, `attendance-${month}.xlsx`))}
            >
              {t('common.downloadExcel')}
            </Button>
          </>
        }
      />
      <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap', mb: 2 }} className="no-print">
        <SectionSelect value={section} onChange={(id) => id && set('section', id)} sx={{ flex: '1 1 200px', maxWidth: 320 }} />
        <TextField
          type="month"
          label={t('attendance.month')}
          value={month}
          onChange={(e) => e.target.value && set('month', e.target.value)}
          sx={{ flex: '1 1 200px', maxWidth: 320 }}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: from, max: to } }}
        />
      </Stack>
      {outside && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {t('attendance.monthOutside', { name: selected.name, from: monthName(from), to: monthName(to) })}
        </Alert>
      )}
      {sectionsLoading ? (
        <Loading />
      ) : !section ? (
        <EmptyState icon="classes" title={t('classes.noSections')} />
      ) : outside ? null : (
        <Query q={q}>
          {({ data }) => (
            // The wide table scrolls by itself; focusable so keyboard users can scroll it too.
            <>
              <Typography variant="h3" sx={{ p: 2 }} className="print-only">
                {data.section.name}, {monthName(data.month)}
              </Typography>
              <TableBox tabIndex={0} role="region" aria-label={`${data.section.name}, ${monthName(data.month)}`}>
                <Table
                  size="small"
                  sx={{
                    // Narrow enough for 31 days beside the menu on a small computer.
                    '& td, & th': { px: { xs: 0.5, md: 0.3 }, py: 0.5, textAlign: 'center', whiteSpace: 'nowrap' },
                    // The name stays in view while the days scroll under it.
                    '& td:nth-of-type(2), & th:nth-of-type(2)': {
                      textAlign: 'left',
                      position: 'sticky',
                      left: 0,
                      zIndex: 1,
                      pr: 1,
                      // A long name goes on in a second line instead of being cut off.
                      minWidth: { xs: 110, sm: 150 },
                      maxWidth: { xs: 140, sm: 'none' },
                      whiteSpace: 'normal',
                      lineHeight: 1.25,
                      '@media print': { position: 'static', maxWidth: 'none' },
                    },
                    '& td:nth-of-type(2)': { bgcolor: 'background.paper' },
                    // Printers leave colours out unless they are told: the grey of the days off, and lines to follow a child.
                    '@media print': { '& td, & th': { border: '1px solid #999', printColorAdjust: 'exact' } },
                  }}
                >
                  <TableHead>
                    <TableRow>
                      <TableCell>#</TableCell>
                      <TableCell>{t('common.name')}</TableCell>
                      {data.days.map((d) => (
                        <TableCell key={d.date} sx={{ color: d.off ? 'text.secondary' : undefined }}>
                          {Number(d.date.slice(8))}
                        </TableCell>
                      ))}
                      <TableCell>{t('attendance.short.P')}</TableCell>
                      <TableCell>{t('attendance.short.A')}</TableCell>
                      <TableCell>%</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.students.map((s) => (
                      <TableRow key={s.studentId}>
                        <TableCell>{s.rollNumber ?? ''}</TableCell>
                        <TableCell>{s.name}</TableCell>
                        {data.days.map((d) => (
                          <TableCell
                            key={d.date}
                            sx={{
                              bgcolor: d.off ? 'background.default' : undefined,
                              color: s.statuses[d.date] === 'A' ? 'error.main' : undefined,
                              fontWeight: s.statuses[d.date] === 'A' ? 700 : 400,
                            }}
                          >
                            {d.off ? '' : s.statuses[d.date] ? t(`attendance.short.${s.statuses[d.date]}`) : ''}
                          </TableCell>
                        ))}
                        <TableCell>{s.totals.present}</TableCell>
                        <TableCell>{s.totals.absent}</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: s.totals.percent !== null && s.totals.percent < 75 ? 'error.main' : undefined }}>
                          {s.totals.percent ?? '–'}
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell />
                      <TableCell sx={{ fontWeight: 700 }}>{t('attendance.presentPerDay')}</TableCell>
                      {data.days.map((d) => (
                        <TableCell key={d.date}>{d.off ? '' : data.dayTotals[d.date] || ''}</TableCell>
                      ))}
                      <TableCell colSpan={3} />
                    </TableRow>
                  </TableBody>
                </Table>
              </TableBox>
              <Box sx={{ py: 2 }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('attendance.registerLegend')}
                </Typography>
              </Box>
            </>
          )}
        </Query>
      )}
    </>
  );
}
