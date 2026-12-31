import { useParams, useSearchParams } from 'react-router';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { EmptyState, PageHeader, Query, useTitle } from '../../shared/components/ui';
import { I } from '../../theme/icons';
import CardPaper, { usePicturesReady } from '../cards/CardPaper';
import CardKind, { kindOf } from '../cards/CardKind';
import FinalReport from '../cards/FinalReport';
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
  const kind = kindOf(params);
  const q = useGet(`/report-cards/${studentId}`, { term: kind === 'final' ? 'YEAR' : term });
  const data = q.data?.data;
  const name = data?.student.name;
  // A class with the school's own card: that one first, and the marks on their own beside it.
  const own = Boolean(data?.form) && kind !== 'marks';
  const ready = usePicturesReady(own && kind === 'school' ? data.form : null, own ? [data.photoUrl] : []);
  const Card = !own ? ReportCard : kind === 'final' ? FinalReport : CardPaper;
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
            <Button startIcon={<I.print />} variant="contained" disabled={!data || (own && !ready)} onClick={() => window.print()}>
              {t('common.print')}
            </Button>
          }
        />
        {data?.form && <CardKind value={kind} onChange={(x) => setParams({ term, kind: x }, { replace: true })} />}
        {/* Only when it is clear which card it is: the school's own one has all terms on it. */}
        {!own && (data || q.isError) && (
          <TermSelect
            terms={RESULT_TERMS}
            value={term}
            onChange={(x) => setParams({ term: x, ...(data?.form && { kind: 'marks' }) }, { replace: true, preventScrollReset: true })}
            sx={{ mb: 2, maxWidth: { sm: 240 } }}
          />
        )}
      </Box>
      {notHere ? (
        <EmptyState icon="marks" title={t('students.noClassThisYear', { year: selected?.name })} />
      ) : (
        <Query q={q}>{() => <Card data={data} />}</Query>
      )}
    </>
  );
}
