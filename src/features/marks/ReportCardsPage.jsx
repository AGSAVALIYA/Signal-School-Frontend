import { useSearchParams } from 'react-router';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { EmptyState, PageHeader, Query, useTitle } from '../../shared/components/ui';
import { I } from '../../theme/icons';
import ReportCard from './ReportCard';
import TermSelect from './TermSelect';
import { RESULT_TERMS } from './marks';

// The report cards of a whole class: one page per child, printed in one go.
export default function ReportCardsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const sectionId = Number(params.get('sectionId')) || null;
  const term = RESULT_TERMS.includes(params.get('term')) ? params.get('term') : 'S1';
  const q = useGet(sectionId && '/report-cards', { sectionId, term });
  const { cards = [], ...sheet } = q.data?.data ?? {};
  const name = cards[0]?.section;
  useTitle(name ? t('results.cardsOf', { name }) : t('results.cards'));
  return (
    <>
      <Box className="no-print">
        <PageHeader
          back={`/marks/results${sectionId ? `?sectionId=${sectionId}&term=${term}` : ''}`}
          title={name ? t('results.cardsOf', { name }) : t('results.cards')}
          subtitle={cards.length ? t('results.pages', { count: cards.length }) : undefined}
          actions={
            <Button startIcon={<I.print />} variant="contained" disabled={!cards.length} onClick={() => window.print()}>
              {t('common.print')}
            </Button>
          }
        />
        <TermSelect
          terms={RESULT_TERMS}
          value={term}
          onChange={(x) => setParams({ sectionId, term: x }, { replace: true, preventScrollReset: true })}
          sx={{ mb: 2, maxWidth: { sm: 240 } }}
        />
      </Box>
      {!sectionId ? (
        <EmptyState icon="marks" title={t('errors.NOT_FOUND')} />
      ) : (
        <Query q={q}>
          {() =>
            cards.length ? (
              <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 3, '@media print': { display: 'block' } }}>
                {cards.map((card) => (
                  <ReportCard key={card.student.id} data={{ ...sheet, ...card }} />
                ))}
              </Box>
            ) : (
              <EmptyState icon="students" title={t('marks.noChildren')} />
            )
          }
        </Query>
      )}
    </>
  );
}
