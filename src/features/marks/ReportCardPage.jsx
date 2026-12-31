import { useParams, useSearchParams } from 'react-router';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { EmptyState, PageHeader, Query, useTitle } from '../../shared/components/ui';
import { I } from '../../theme/icons';
import ReportCard from './ReportCard';
import TermSelect from './TermSelect';
import { RESULT_TERMS } from './marks';

// The report card of one child, to look at and to print.
export default function ReportCardPage() {
  const { t } = useTranslation();
  const { studentId } = useParams();
  const { selected } = useYear();
  const [params, setParams] = useSearchParams();
  const term = RESULT_TERMS.includes(params.get('term')) ? params.get('term') : 'S1';
  const q = useGet(`/report-cards/${studentId}`, { term });
  const name = q.data?.data.student.name;
  // Also the file name when it is saved as PDF.
  useTitle(name ? `${t('marks.reportCard')}, ${name}` : t('marks.reportCard'));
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
        <TermSelect
          terms={RESULT_TERMS}
          value={term}
          onChange={(x) => setParams({ term: x }, { replace: true, preventScrollReset: true })}
          sx={{ mb: 2, maxWidth: { sm: 240 } }}
        />
      </Box>
      {notHere ? (
        <EmptyState icon="marks" title={t('students.noClassThisYear', { year: selected?.name })} />
      ) : (
        <Query q={q}>{({ data }) => <ReportCard data={data} />}</Query>
      )}
    </>
  );
}
