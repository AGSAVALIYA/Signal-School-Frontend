import { useSearchParams } from 'react-router';
import { Alert, Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useGetEach } from '../../api/hooks';
import { api } from '../../api/client';
import { EmptyState, Loading, PageHeader, Query, wholeYears } from '../../shared/components/ui';
import { useSections } from '../../shared/components/SectionSelect';
import { useYear } from '../../app/YearContext';
import { fmtDate } from '../../shared/utils/format';
import { useAction } from '../../shared/hooks/useNotify';
import { I } from '../../theme/icons';
import useMyClasses from '../students/useMyClasses';
import EveryClass from './EveryClass';
import RegisterFilter from './RegisterFilter';
import RegisterView from './RegisterViews';
import { hasRows } from './registerCounts';
import { isShort, timeOf } from './registerTime';

const PATH = '/attendance/register';
const ALL = 'all';
const changed = (params, changes) => {
  const next = new URLSearchParams(params);
  Object.entries(changes).forEach(([key, value]) => (value === null ? next.delete(key) : next.set(key, value)));
  return next;
};

// The attendance of a class or the whole school for a day, a week, a month or any dates: to see, to print (the browser does
// it, so every script is right) and as Excel. Class and time live in the address.
export default function RegisterPage() {
  const { t } = useTranslation();
  const classes = useSections();
  const { mine, loading: mineLoading } = useMyClasses();
  const { selected: year } = useYear();
  const [params, setParams] = useSearchParams();
  const run = useAction();
  const loading = classes.isLoading || mineLoading;
  const time = timeOf(params, year);
  const all = params.get('section') === ALL;
  // Teachers start on their own class. A class that is gone, or of another year, is not in the list.
  const list = loading ? [] : classes.sections;
  const section = all ? null : (list.find((s) => s.id === Number(params.get('section'))) ?? list.find((s) => mine(s.id)) ?? list[0] ?? null);
  // The class goes into the address with every change, so that a link shows the same to somebody with other classes. At once
  // (flushSync), and on top of the address as it is now, not as it was last drawn: two dates are typed faster than a year of
  // attendance is drawn.
  const set = (changes) =>
    setParams(changed(new URLSearchParams(window.location.search), { ...(section && { section: section.id }), ...changes }), {
      replace: true,
      preventScrollReset: true,
      flushSync: true,
    });
  const ask = time.ask && (all || section) ? { ...(section && { sectionId: section.id }), ...time.ask } : null;
  // While another time loads, the one before stays where it is, paler; another class starts empty.
  const q = useGet(ask && '/attendance/register', ask ?? undefined, {
    placeholderData: (before, query) => (query && query.queryKey[1]?.sectionId === ask?.sectionId ? before : undefined),
  });
  const shown = ask && !q.isPlaceholderData ? q.data?.data : null;
  const empty = Boolean(shown) && !hasRows(shown);
  // For all classes: the register of each of them under the lines of the whole school.
  const each = all && shown ? shown.sections.filter((s) => s.children > 0) : [];
  const registers = useGetEach(
    '/attendance/register',
    each.map((s) => ({ sectionId: s.id, ...time.ask })),
  );
  const waiting = registers.some((x) => !x.data);
  return (
    <>
      {/* On a phone both buttons stand in one line. */}
      <Box
        className="no-print"
        sx={(th) => ({ [th.breakpoints.down('sm')]: { '& .MuiButton-root': { px: 1.1, fontSize: '0.93rem' }, '& .MuiButton-startIcon': { mr: 0.6 } } })}
      >
        <PageHeader
          title={t('attendance.registerTitle')}
          back="/attendance"
          actions={
            <>
              <Button data-find="print" startIcon={<I.print />} onClick={() => window.print()} variant="tonal" disabled={!shown || empty || waiting}>
                {t('common.print')}
              </Button>
              <Button
                data-find="download"
                startIcon={<I.download />}
                variant="tonal"
                disabled={!ask || empty}
                onClick={() => run(() => api.download('/attendance/register', { ...ask, format: 'xlsx' }, 'attendance.xlsx'))}
              >
                {t('common.downloadExcel')}
              </Button>
            </>
          }
        />
      </Box>
      {!loading && !classes.data ? (
        <Query q={classes} />
      ) : !loading && !classes.sections.length ? (
        <EmptyState icon="classes" title={t('classes.noSections')} />
      ) : (
        <>
          <RegisterFilter time={time} year={year} section={section} all={all} loading={loading} set={set} />
          {time.outside ? (
            <Alert severity="info">
              {wholeYears(t('attendance.register.outside', { name: year.name, from: fmtDate(year.startDate), to: fmtDate(year.endDate) }))}
            </Alert>
          ) : time.wrong ? null : !ask ? (
            <Loading />
          ) : (
            <Query q={q}>
              {({ data }) => (
                <Box
                  className={isShort(data) ? 'print-portrait' : undefined}
                  aria-busy={q.isPlaceholderData || undefined}
                  sx={{ transition: 'opacity .2s', ...(q.isPlaceholderData && { opacity: 0.45, transitionDelay: '.15s' }) }}
                >
                  <RegisterView data={data} linkOf={(id) => `${PATH}?${changed(params, { section: id })}`} />
                  {each.length > 0 && (
                    <EveryClass classes={each} registers={registers}>
                      {(one) => <RegisterView data={one} />}
                    </EveryClass>
                  )}
                </Box>
              )}
            </Query>
          )}
        </>
      )}
    </>
  );
}
