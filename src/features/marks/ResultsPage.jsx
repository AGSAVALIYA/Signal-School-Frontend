import { useMemo } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import { Alert, Box, Button, Link, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import DataTable from '../../shared/components/DataTable';
import SectionSelect, { useSections } from '../../shared/components/SectionSelect';
import { Row, Rows } from '../../shared/components/pieces';
import { EmptyState, Loading, PageHeader, Query, useTitle } from '../../shared/components/ui';
import useDesktop from '../../shared/hooks/useDesktop';
import { useAction } from '../../shared/hooks/useNotify';
import { can } from '../../shared/utils/permissions';
import { I } from '../../theme/icons';
import RegisterSheet from '../attendance/RegisterSheet';
import useMyClasses from '../students/useMyClasses';
import MarksTabs from './MarksTabs';
import TermSelect from './TermSelect';
import { RESULT_TERMS, showResult } from './marks';

const NONE = '–';
const percent = (n) => (n === null ? NONE : `${n}%`);
// In a column whose header says out of how many: "42", "42 (B)" or "A".
const short = (r) => (!r ? NONE : r.marks === null ? r.grade : `${r.marks}${r.grade ? ` (${r.grade})` : ''}`);
const sameMax = (students, id) => {
  const all = new Set(students.map((s) => s.results[id]?.maxMarks).filter(Boolean));
  return all.size === 1 ? [...all][0] : null;
};

// A class: every child with every subject. On a phone one line per child; what is printed is the same everywhere.
function ClassResults({ data, term }) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const { access } = useAuth();
  const { readOnly, selected } = useYear();
  const { section, subjects, students } = data;
  const card = (s) => `/report-card/${s.studentId}?term=${term}&kind=marks`;
  const columns = useMemo(
    () => [
      { key: 'roll', title: '#', hint: t('students.fields.rollNumber'), className: 'roll', width: 8, cell: (s) => s.rollNumber ?? '' },
      { key: 'name', title: t('common.name'), className: 'name', to: (s) => `/report-card/${s.studentId}?term=${term}&kind=marks` },
      ...subjects.map((x) => {
        const max = sameMax(students, x.id);
        return {
          key: x.id,
          title: x.name,
          small: max && t('results.outOf', { max }),
          className: 'subject',
          least: 17,
          mark: (s) => (s.results[x.id] ? undefined : { 'data-missing': '' }),
          cell: (s) => (max || !s.results[x.id] ? short(s.results[x.id]) : showResult(s.results[x.id])),
        };
      }),
      { key: 'total', title: t('results.total'), className: 'total', width: 21, cell: (s) => showResult(s.total) || NONE },
      { key: '%', title: '%', className: 'total', width: 12, cell: (s) => s.total?.percent ?? NONE },
      {
        key: 'came',
        title: t('nav.attendance'),
        className: 'total',
        width: 25,
        cell: (s) => percent(s.attendance.percent),
      },
    ],
    [subjects, students, term, t],
  );
  if (!subjects.length) return <EmptyState icon="marks" title={t('marks.noSubjects')} />;
  if (!students.length) return <EmptyState icon="students" title={t('marks.noChildren')} />;
  const missing = subjects.filter((x) => x.missing);
  const enters = can(access, 'marks.write') && !readOnly && term !== 'YEAR';
  const paper = (
    <RegisterSheet
      title={`${section.name}, ${t(`marks.terms.${term}`)} ${selected?.name ?? ''}`}
      columns={columns}
      rows={students}
      largest={10}
      paperOnly={!desktop}
      legend={t('results.legend')}
    />
  );
  return (
    <>
      {missing.length > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {t('results.missing')}{' '}
          {missing.map((x, i) => {
            const text = `${x.name} (${t('students.count', { count: x.missing })})`;
            return (
              <span key={x.id}>
                {enters ? (
                  <Link component={RouterLink} to={`/marks?sectionId=${section.id}&subjectId=${x.id}&term=${term}`} sx={{ color: 'inherit', fontWeight: 700 }}>
                    {text}
                  </Link>
                ) : (
                  <b>{text}</b>
                )}
                {i < missing.length - 1 ? ', ' : ''}
              </span>
            );
          })}
        </Alert>
      )}
      {!desktop && (
        <Rows className="no-print">
          {students.map((s) => {
            const open = subjects.filter((x) => !s.results[x.id]);
            const own = open.filter((x) => x.missing < students.length).map((x) => x.name); // what everybody lacks is said above
            return (
              <Row
                key={s.studentId}
                to={card(s)}
                title={`${s.rollNumber ? `${s.rollNumber}. ` : ''}${s.name}`}
                detail={
                  open.length === subjects.length
                    ? t('results.nothing')
                    : [showResult(s.total), own.length > 0 && t('results.missingIn', { subjects: own.join(', ') })].filter(Boolean).join('. ') ||
                      subjects.map((x) => `${x.name} ${short(s.results[x.id])}`).join(', ')
                }
                end={s.total && <b>{percent(s.total.percent)}</b>}
              />
            );
          })}
        </Rows>
      )}
      {paper}
      {desktop && (
        <Typography variant="body2" className="paper-legend" sx={{ '@media screen': { mt: 1.25, color: 'text.secondary' } }}>
          {t('results.legend')}
        </Typography>
      )}
    </>
  );
}

// Every class in one line: whose marks are complete, and whom to ask for the others.
function AllClasses({ data, term }) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const { sections } = data;
  if (!sections.length) return <EmptyState icon="classes" title={t('classes.noSections')} />;
  const state = (s) => {
    if (!s.subjects) return t('marks.noSubjects');
    if (!s.missing.length) return s.children ? t('results.complete') : t('marks.noChildren');
    const none = s.missing.length === s.subjects && s.missing.every((x) => x.children === s.children);
    if (none) return t('results.nothing');
    return t('results.missingIn', { subjects: s.missing.map((x) => (x.teacher ? `${x.name} (${x.teacher})` : x.name)).join(', ') });
  };
  const to = (s) => `/marks/results?sectionId=${s.id}&term=${term}`;
  return desktop ? (
    <DataTable
      label={t('results.tabs.results')}
      rows={sections}
      to={to}
      columns={[
        { key: 'name', title: t('students.fields.class'), short: true, cell: (s) => s.name },
        { key: 'children', title: t('attendance.register.children'), num: true, short: true, cell: (s) => s.children },
        { key: 'state', title: t('nav.marks'), cell: (s) => (s.missing.length ? <span className="tag wide">{state(s)}</span> : state(s)) },
        { key: 'average', title: t('results.average'), num: true, short: true, cell: (s) => <b>{percent(s.percent)}</b> },
      ]}
    />
  ) : (
    <Rows>
      {sections.map((s) => (
        <Row key={s.id} to={to(s)} wait={s.missing.length > 0} title={s.name} detail={state(s)} end={s.percent !== null && <b>{percent(s.percent)}</b>} />
      ))}
    </Rows>
  );
}

// What the marks of a term or the whole year come to: a class with all its subjects, or all classes. To see, to print, as Excel, and the
// way to the report cards of the whole class.
export default function ResultsPage() {
  const { t } = useTranslation();
  const { role, access } = useAuth();
  const run = useAction();
  const classes = useSections();
  const { mine, loading: mineLoading } = useMyClasses();
  const [params, setParams] = useSearchParams();
  const loading = classes.isLoading || mineLoading;
  const wanted = params.get('sectionId');
  // A teacher begins with the own class, the others with the whole school.
  const section = loading
    ? null
    : (classes.sections.find((s) => s.id === Number(wanted)) ??
      (role === 'teacher' && wanted !== 'all' ? classes.sections.find((s) => mine(s.id)) : null) ??
      null);
  const asked = RESULT_TERMS.includes(params.get('term')) ? params.get('term') : null;
  const ask = { ...(section && { sectionId: section.id }), ...(asked && { term: asked }) };
  const q = useGet(!loading && '/results', ask);
  const term = asked ?? q.data?.data.term ?? 'S1';
  const show = (patch) => setParams({ sectionId: section?.id ?? 'all', term, ...patch }, { replace: true, preventScrollReset: true });
  const teaches = can(access, 'marks.write');
  useTitle([t('results.tabs.results'), section?.name].filter(Boolean).join(', '));
  const some = section && q.data?.data.students?.length > 0 && q.data.data.subjects.length > 0;
  return (
    <>
      <Box className="no-print">
        <PageHeader title={t(teaches ? 'nav.marks' : 'nav.results')} help={t('help.results')} />
        {teaches && <MarksTabs value="results" query={{ sectionId: section?.id, term: term === 'YEAR' ? null : term }} />}
        <Box sx={{ display: 'grid', gap: 1.5, mb: 2, gridTemplateColumns: { xs: '1fr 1fr', md: '200px 180px 1fr' }, alignItems: 'end' }}>
          <SectionSelect allowAll value={section?.id ?? null} onChange={(id) => show({ sectionId: id ?? 'all' })} />
          <TermSelect terms={RESULT_TERMS} value={term} onChange={(x) => show({ term: x })} />
          <Stack
            direction="row"
            sx={{ gridColumn: { xs: '1 / -1', md: 'auto' }, gap: 1, flexWrap: 'wrap', justifyContent: { md: 'flex-end' }, pb: { md: 0.75 } }}
          >
            {(some || (section?.reportForm && section.studentCount > 0)) && (
              <Button
                data-find="report-cards"
                variant="contained"
                startIcon={<I.print />}
                component={RouterLink}
                to={`/marks/results/cards?sectionId=${section.id}&term=${term}${some ? '&kind=marks' : ''}`}
              >
                {t('results.cards')}
              </Button>
            )}
            {some && (
              <Button variant="tonal" onClick={() => window.print()}>
                {t('results.printList')}
              </Button>
            )}
            <Button
              variant="tonal"
              startIcon={<I.download />}
              disabled={!q.data}
              onClick={() => run(() => api.download('/results', { ...ask, term, format: 'xlsx' }, 'results.xlsx'))}
            >
              {t('common.downloadExcel')}
            </Button>
          </Stack>
        </Box>
      </Box>
      {!loading && !classes.data ? (
        <Query q={classes} />
      ) : loading ? (
        <Loading />
      ) : (
        <Query q={q}>{({ data }) => (data.students ? <ClassResults data={data} term={term} /> : <AllClasses data={data} term={term} />)}</Query>
      )}
    </>
  );
}
