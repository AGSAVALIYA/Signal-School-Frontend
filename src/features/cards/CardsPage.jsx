import { useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import { Box, Button, IconButton, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useGet, useSend } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import SectionSelect, { useSections } from '../../shared/components/SectionSelect';
import Segments from '../../shared/components/Segments';
import { Face } from '../../shared/components/LongList';
import { Row, Rows } from '../../shared/components/pieces';
import { EmptyState, Loading, PageHeader, Query } from '../../shared/components/ui';
import { useAction } from '../../shared/hooks/useNotify';
import { todayISO } from '../../shared/utils/format';
import { I } from '../../theme/icons';
import MarksTabs from '../marks/MarksTabs';
import useMyClasses from '../students/useMyClasses';
import CardForm, { TERM_ITEMS } from './CardForm';
import { FINAL } from './final';
import { FORMS, progress, progressOfYear, termNow } from './forms';

// The school's own report card, filled in child by child: a class with how far each card is, then one child after the other.
export default function CardsPage() {
  const { t } = useTranslation();
  const run = useAction();
  const { selected, readOnly } = useYear();
  const { sections: all, isPending, isError, ...classes } = useSections();
  const { mine, loading } = useMyClasses();
  const [params, setParams] = useSearchParams();
  const [chosen, setTerm] = useState(null);
  const term = chosen ?? termNow(selected, todayISO());
  // Every class can be chosen, so that nobody wonders where the others are; one without this card says so.
  const sections = all.filter((s) => mine(s.id));
  const first = sections.find((s) => s.reportForm);
  const section = first && (sections.find((s) => s.id === Number(params.get('sectionId'))) ?? first);
  const q = useGet(section?.reportForm && '/report-forms', { sectionId: section?.id });
  const { children = [] } = q.data?.data ?? {};
  const at = children.findIndex((c) => c.studentId === Number(params.get('child')));
  const child = children[at];
  const form = FORMS[section?.reportForm];
  const save = useSend((body) => api.put('/report-forms', body), { invalidate: ['/report-forms', '/report-cards'] });
  const show = (patch, options) => setParams({ ...(section && { sectionId: section.id }), ...patch }, options);

  if (child)
    return (
      <>
        <PageHeader
          back={`/marks/cards?sectionId=${section.id}`}
          title={child.name}
          tabTitle={`${t('cards.tab')}, ${child.name}`}
          subtitle={section.name}
          aside={
            <IconButton
              component={RouterLink}
              to={`/report-card/${child.studentId}${term === FINAL ? '?kind=final' : ''}`}
              aria-label={t('marks.openReportCard')}
            >
              <I.print />
            </IconButton>
          }
        />
        <CardForm
          key={child.enrollmentId}
          form={form}
          child={child}
          term={term}
          onTerm={setTerm}
          readOnly={readOnly}
          onSave={(answers) => run(() => save.mutateAsync({ enrollmentId: child.enrollmentId, answers }))}
          onNext={
            children[at + 1] &&
            (() => {
              show({ child: children[at + 1].studentId }, { replace: true });
              window.scrollTo(0, 0);
            })
          }
        />
      </>
    );
  return (
    <>
      <PageHeader title={t('nav.marks')} help={t('help.cards')} />
      <MarksTabs value="cards" query={{ sectionId: section?.id }} />
      {isPending && !isError ? (
        <Loading />
      ) : isError ? (
        <Query q={{ ...classes, isError }} />
      ) : loading ? (
        <Loading />
      ) : !section ? (
        <EmptyState icon="marks" title={t('cards.none')} text={t('cards.noneText')} />
      ) : (
        <>
          <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 1.5, mb: 2, alignItems: { sm: 'center' } }}>
            <SectionSelect
              filter={(s) => sections.some((x) => x.id === s.id)}
              value={section.id}
              onChange={(id) => setParams({ sectionId: id }, { replace: true })}
              sx={{ width: { sm: 320 } }}
            />
            {form && (
              <Button
                sx={{ whiteSpace: 'nowrap', flex: 'none' }}
                variant="tonal"
                startIcon={<I.print />}
                component={RouterLink}
                to={`/marks/results/cards?sectionId=${section.id}${term === FINAL ? '&kind=final' : ''}`}
                disabled={!children.length}
              >
                {t('results.cards')}
              </Button>
            )}
          </Stack>
          {!form ? (
            <EmptyState
              icon="marks"
              title={t('cards.notThis', { name: section.name })}
              text={t('cards.noneText')}
              action={
                <Button variant="contained" component={RouterLink} to={`/marks/results/cards?sectionId=${section.id}&term=YEAR`}>
                  {t('cards.withMarks')}
                </Button>
              }
            />
          ) : (
            <>
              <Box sx={{ mb: 2 }}>
                <Segments aria-label={t('marks.term')} items={TERM_ITEMS} value={term} onChange={setTerm} />
              </Box>
              <Query q={q}>
                {() =>
                  children.length ? (
                    <Rows>
                      {children.map((c) => {
                        const { done, total } = term === FINAL ? progressOfYear(form, c.answers) : progress(form, c.answers, term);
                        return (
                          <Row
                            key={c.enrollmentId}
                            to={`/marks/cards?sectionId=${section.id}&child=${c.studentId}`}
                            face={<Face name={c.name} src={c.thumbUrl} />}
                            title={`${c.rollNumber ? `${c.rollNumber}. ` : ''}${c.name}`}
                            detail={done === total ? t('cards.full') : done ? undefined : t('cards.empty')}
                            end={t('common.of', { done, total })}
                          />
                        );
                      })}
                    </Rows>
                  ) : (
                    <EmptyState icon="students" title={t('marks.noChildren')} />
                  )
                }
              </Query>
            </>
          )}
        </>
      )}
    </>
  );
}
