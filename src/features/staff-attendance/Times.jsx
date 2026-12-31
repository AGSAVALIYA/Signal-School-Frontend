import { useMemo } from 'react';
import dayjs from 'dayjs';
import { useSearchParams } from 'react-router';
import { Alert, Box, Button, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { api } from '../../api/client';
import DataTable from '../../shared/components/DataTable';
import { Face } from '../../shared/components/LongList';
import { Fact, Facts, Row, Rows, Section } from '../../shared/components/pieces';
import { EmptyState, Query } from '../../shared/components/ui';
import useDesktop from '../../shared/hooks/useDesktop';
import { useAction } from '../../shared/hooks/useNotify';
import { fmtDay } from '../../shared/utils/format';
import { roleName } from '../../shared/utils/permissions';
import { I } from '../../theme/icons';
import RegisterFilter from '../attendance/RegisterFilter';
import RegisterSheet from '../attendance/RegisterSheet';
import { LONGEST_GRID, isShort, timeText } from '../attendance/registerTime';
import { daysOf, hours, monthsOf, spanOf, staffTimeOf } from './times';

const PATH = '/staff-attendance';
const NONE = '–';

// In, out, everything between, and the time from the first punch to the last: the same four columns everywhere.
const columnsOf = (t, word) => [
  { key: 'in', title: t('staffAttendance.in'), cell: (d) => (d.in ? <b>{d.in}</b> : <span className={d.absent ? 'day' : 'quiet'} data-status={d.absent ? 'A' : undefined}>{word(d)}</span>) }, // prettier-ignore
  { key: 'between', title: t('staffAttendance.between'), cell: (d) => (d.between?.length ? d.between.join(', ') : NONE) },
  { key: 'out', title: t('staffAttendance.out'), cell: (d) => (d.out ? <b>{d.out}</b> : NONE) },
  { key: 'hours', title: t('staffAttendance.hours'), num: true, short: true, cell: (d) => hours(d.minutes) },
];
const onPaper = (t, word) => [
  { key: 'in', title: t('staffAttendance.in'), width: 26, cell: (d) => d.in ?? word(d), mark: (d) => (d.absent ? { 'data-status': 'A' } : undefined) },
  { key: 'between', title: t('staffAttendance.between'), width: 58, cell: (d) => d.between?.join(', ') ?? '' },
  { key: 'out', title: t('staffAttendance.out'), width: 20, cell: (d) => d.out ?? '' },
  { key: 'hours', title: t('staffAttendance.hours'), width: 20, cell: (d) => (d.minutes ? hours(d.minutes) : '') },
];
const line = (t, d) =>
  [d.between?.length > 0 && `${t('staffAttendance.between')}: ${d.between.join(', ')}`, d.minutes > 0 && `${t('staffAttendance.hours')}: ${hours(d.minutes)}`]
    .filter(Boolean)
    .join('. ');
const inOut = (d) => (d.out ? `${d.in} – ${d.out}` : d.in);
// On a phone the times stand under the name, so that both have the whole width.
const Lines = ({ d }) => {
  const { t } = useTranslation();
  return (
    <>
      <Box component="span" sx={{ display: 'block', fontSize: '1.08rem', fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
        {inOut(d)}
      </Box>
      {line(t, d)}
    </>
  );
};

// One day: everybody of the staff with their times.
function DayView({ data, linkOf }) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const [{ date, off, holiday, known }] = data.days;
  const rows = useMemo(() => data.staff.filter((p) => p.linked).map((p) => ({ ...p, ...p.days[date], id: p.userId })), [data, date]);
  const today = date === data.today;
  const came = rows.filter((p) => p.in);
  const word = (p) => (p.absent ? t(today ? 'staffAttendance.notYet' : 'staffAttendance.notCome') : NONE);
  const paper = useMemo(
    () => [{ key: 'name', title: t('common.name'), className: 'name' }, ...onPaper(t, (p) => (p.absent ? t('staffAttendance.notCome') : ''))],
    [t],
  );
  if (!came.length && (off || !known))
    return (
      <EmptyState
        icon={off ? 'holidays' : 'history'}
        title={
          off
            ? holiday
              ? t('attendance.dayOff', { name: holiday })
              : t('attendance.weeklyOff')
            : t(today ? 'staffAttendance.nobodyYet' : 'staffAttendance.noData')
        }
      />
    );
  const label = `${t('nav.staffAttendance')}, ${timeText(data)}`;
  return (
    <>
      <Section title={t('today.came', { present: came.length, total: rows.length })} note={fmtDay(date)} sx={{ '@media print': { display: 'none' } }}>
        {desktop ? (
          <DataTable
            label={label}
            rows={rows}
            to={(p) => linkOf(p.userId)}
            columns={[
              {
                key: 'name',
                title: t('common.name'),
                cell: (p) => (
                  <>
                    <Face name={p.name} src={p.thumbUrl} />
                    <b>{p.name}</b>
                  </>
                ),
              },
              ...columnsOf(t, word),
            ]}
          />
        ) : (
          <Rows>
            {rows.map((p) => (
              <Row
                key={p.id}
                to={linkOf(p.userId)}
                face={<Face name={p.name} src={p.thumbUrl} />}
                title={p.name}
                detail={p.in ? <Lines d={p} /> : roleName(t, p)}
                end={
                  p.in ? undefined : (
                    <span className={p.absent ? 'day' : 'quiet'} data-status={p.absent ? 'A' : undefined}>
                      {word(p)}
                    </span>
                  )
                }
              />
            ))}
          </Rows>
        )}
      </Section>
      <RegisterSheet paperOnly portrait title={label} columns={paper} rows={rows} />
    </>
  );
}

// Several days: a line for each of the staff, a column per day (or per month) with the way in above the way out.
function GridView({ data, linkOf }) {
  const { t } = useTranslation();
  const long = data.days.length > LONGEST_GRID;
  const table = useMemo(() => {
    const staff = data.staff.filter((p) => p.linked).map((p) => ({ ...p, id: p.userId }));
    const name = { key: 'name', title: t('common.name'), className: 'name', to: (p) => linkOf(p.userId) };
    const totals = [
      { key: 'came', title: t('staffAttendance.days'), className: 'total', width: 13, cell: (p) => p.totals.came },
      { key: 'absent', title: t('attendance.status.A'), className: 'total', width: 15, cell: (p) => p.totals.absent },
      { key: 'hours', title: t('staffAttendance.hours'), className: 'total', width: 15, cell: (p) => hours(p.totals.minutes) },
    ];
    if (long) {
      const { months, rows } = monthsOf({ ...data, staff });
      return { rows, columns: [name, ...months.map((m) => ({ key: m, title: dayjs(`${m}-01`).format('MMM'), className: 'month', least: 12, cell: (p) => p.months[m] })), ...totals] }; // prettier-ignore
    }
    return {
      rows: staff,
      columns: [
        name,
        ...data.days.map((d) => ({
          key: d.date,
          title: Number(d.date.slice(8)),
          small: dayjs(d.date).format('ddd'),
          hint: d.holiday ?? undefined,
          className: 'time',
          least: 5.8,
          off: d.off,
          mark: (p) => (p.days[d.date]?.absent ? { 'data-status': 'A' } : undefined),
          cell: (p) => {
            const day = p.days[d.date];
            if (!day) return '';
            if (day.absent) return t('attendance.short.A');
            return (
              <>
                <span>{day.in}</span>
                <span>{day.out ?? NONE}</span>
              </>
            );
          },
        })),
        ...totals,
      ],
    };
  }, [data, linkOf, long, t]);
  return (
    <>
      <RegisterSheet title={`${t('nav.staffAttendance')}, ${timeText(data)}`} portrait={isShort(data)} largest={9} {...table} />
      <Typography variant="body2" className="paper-legend" sx={{ '@media screen': { mt: 1.25, color: 'text.secondary' } }}>
        {t(long ? 'staffAttendance.monthsLegend' : 'staffAttendance.legend')}
      </Typography>
    </>
  );
}

// One person: every day with all punches.
function PersonView({ data }) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const [person] = data.staff;
  const rows = useMemo(() => daysOf(data), [data]);
  const word = (d) => (d.absent ? t(d.date === data.today ? 'staffAttendance.notYet' : 'staffAttendance.notCome') : d.holiday || t('staffAttendance.dayOff'));
  const paper = [{ key: 'name', title: t('common.date'), className: 'name' }, ...onPaper(t, word)];
  const label = `${person.name}, ${timeText(data)}`;
  return (
    <>
      <Box sx={{ mb: 2.5, '@media print': { display: 'none' } }}>
        <Facts>
          <Fact label={t('staffAttendance.days')}>{person.totals.came}</Fact>
          <Fact label={t('staffAttendance.notCome')}>{person.totals.absent}</Fact>
          <Fact label={t('staffAttendance.hours')}>{hours(person.totals.minutes)}</Fact>
        </Facts>
      </Box>
      <Box sx={{ '@media print': { display: 'none' } }}>
        {!rows.length ? (
          <EmptyState icon="history" title={t('staffAttendance.noPunch')} />
        ) : desktop ? (
          <DataTable label={label} rows={rows} columns={[{ key: 'name', title: t('common.date'), cell: (d) => d.name }, ...columnsOf(t, word)]} />
        ) : (
          <Rows>
            {rows.map((d) => (
              <Row
                key={d.id}
                title={d.name}
                detail={d.in ? <Lines d={d} /> : undefined}
                end={
                  d.in ? undefined : (
                    <span className={d.absent ? 'day' : 'quiet'} data-status={d.absent ? 'A' : undefined}>
                      {word(d)}
                    </span>
                  )
                }
              />
            ))}
          </Rows>
        )}
      </Box>
      <RegisterSheet paperOnly portrait title={label} columns={paper} rows={rows} />
    </>
  );
}

// The attendance of the staff for a day, a week, a month or any dates, of everybody or (`person` in the address) one of them.
export default function Times({ since, open, onLink }) {
  const { t } = useTranslation();
  const run = useAction();
  const [params, setParams] = useSearchParams();
  const span = useMemo(() => spanOf(since), [since]);
  const time = staffTimeOf(params, span);
  const person = Number(params.get('person')) || undefined;
  const set = (changes) =>
    setParams(
      (now) => {
        Object.entries(changes).forEach(([key, value]) => (value === null ? now.delete(key) : now.set(key, value)));
        return now;
      },
      { replace: true, preventScrollReset: true },
    );
  // The month of somebody, or of the day on screen.
  const month = time.month ?? (time.wrong ? null : time.to.slice(0, 7));
  const linkOf = useMemo(
    () => (id) => `${PATH}?person=${id}${month ? `&month=${month > span.endDate.slice(0, 7) ? span.endDate.slice(0, 7) : month}` : ''}`,
    [month, span],
  );
  const ask = time.ask && { ...time.ask, ...(person && { userId: person }) };
  const q = useGet(ask && PATH, ask ?? undefined, {
    placeholderData: (before, query) => (query && query.queryKey[1]?.userId === person ? before : undefined),
    refetchInterval: 60000, // the day goes on while the page is open
  });
  const data = q.data?.data;
  const linked = data?.staff.some((p) => p.linked);
  if (!since) return <EmptyState icon="history" title={t('staffAttendance.nothingYet')} text={t('staffAttendance.nothingYetText')} />;
  return (
    <>
      <Box
        className="no-print"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1,
          mb: 1.5,
          '& .file': { flex: { xs: '1 1 0', sm: '0 0 auto' }, px: { xs: 1, sm: 2.25 }, fontSize: { xs: 'min(0.93rem, 3.9vw)', sm: '1rem' } },
        }}
      >
        {person && (
          <>
            <Button
              variant="tonal"
              onClick={() => setParams({ period: time.period, ...(time.day && { day: time.day }), ...(time.month && { month: time.month }) })}
              startIcon={<I.back />}
            >
              {t('staffAttendance.everybody')}
            </Button>
            <Typography variant="h2" sx={{ mx: 1 }}>
              {data?.staff[0]?.name}
            </Typography>
          </>
        )}
        <Box sx={{ flex: { xs: person ? '1 0 100%' : '0 0 0px', sm: 1 }, display: { xs: person ? 'block' : 'none', sm: 'block' } }} />
        <Button className="file" startIcon={<I.print />} variant="tonal" onClick={() => window.print()} disabled={!linked}>
          {t('common.print')}
        </Button>
        <Button
          className="file"
          startIcon={<I.download />}
          variant="tonal"
          disabled={!linked}
          onClick={() => run(() => api.download(PATH, { ...ask, format: 'xlsx' }, 'staff-attendance.xlsx'))}
        >
          {t('common.downloadExcel')}
        </Button>
      </Box>
      <RegisterFilter time={time} year={span} classes={false} set={set} />
      {open > 0 && !person && (
        <Alert
          className="no-print"
          severity="info"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" onClick={onLink}>
              {t('staffAttendance.linkNow')}
            </Button>
          }
        >
          {t('staffAttendance.open', { count: open })}
        </Alert>
      )}
      {time.outside ? (
        <EmptyState icon="history" title={t('staffAttendance.noData')} />
      ) : (
        ask && (
          <Query q={q}>
            {({ data: x }) => (
              <Box
                className={isShort(x) || person ? 'print-portrait' : undefined}
                aria-busy={q.isPlaceholderData || undefined}
                sx={{ transition: 'opacity .2s', ...(q.isPlaceholderData && { opacity: 0.45, transitionDelay: '.15s' }) }}
              >
                {!linked ? (
                  <EmptyState icon="staff" title={t('staffAttendance.nobodyLinked')} text={t('staffAttendance.linkText')} action={<Button variant="contained" onClick={onLink}>{t('staffAttendance.linkNow')}</Button>} /> // prettier-ignore
                ) : person ? (
                  <PersonView data={x} />
                ) : x.days.length === 1 ? (
                  <DayView data={x} linkOf={linkOf} />
                ) : (
                  <GridView data={x} linkOf={linkOf} />
                )}
              </Box>
            )}
          </Query>
        )
      )}
    </>
  );
}
