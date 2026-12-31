import { useMemo } from 'react';
import dayjs from 'dayjs';
import { Link as RouterLink } from 'react-router';
import { Box, Button, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import DataTable from '../../shared/components/DataTable';
import { Row, Rows, Section, SignalBar } from '../../shared/components/pieces';
import { EmptyState } from '../../shared/components/ui';
import useDesktop from '../../shared/hooks/useDesktop';
import { todayISO } from '../../shared/utils/format';
import { can } from '../../shared/utils/permissions';
import useMyClasses from '../students/useMyClasses';
import RegisterSheet from './RegisterSheet';
import { LOW, byMonth, dayCount, schoolTotal } from './registerCounts';
import { LONGEST_GRID, isShort, timeText } from './registerTime';

const low = (percent) => percent !== null && percent < LOW;
const percent = (s) => (s.percent === null ? NONE : `${s.percent}%`);
const lowMark = (percent) => (low(percent) ? { 'data-low': '' } : undefined);
const NONE = '–';

// Totals at the end of every line: days the child came and was absent, and the share.
const totalsOf = (t) => [
  { key: 'P', title: t('attendance.short.P'), hint: t('attendance.status.P'), className: 'total', width: 10, cell: (s) => s.totals.present },
  { key: 'A', title: t('attendance.short.A'), hint: t('attendance.status.A'), className: 'total', width: 10, cell: (s) => s.totals.absent },
  { key: '%', title: '%', className: 'total', width: 11, cell: (s) => s.totals.percent ?? NONE, mark: (s) => lowMark(s.totals.percent) },
];
const childOf = (t) => [
  { key: 'roll', title: '#', hint: t('students.fields.rollNumber'), className: 'roll', width: 8, cell: (s) => s.rollNumber ?? '' },
  { key: 'name', title: t('common.name'), className: 'name' },
];

const Legend = ({ children }) => (
  <Typography variant="body2" className="paper-legend" sx={{ '@media screen': { mt: 1.25, color: 'text.secondary' } }}>
    {children}
  </Typography>
);

// Up to a month: one column per day.
function daysTable({ days, dayTotals }, t) {
  const months = [...new Set(days.map((d) => d.date.slice(0, 7)))];
  const letter = (s, d) => (d.off ? undefined : s.statuses[d.date]);
  return {
    columns: [
      ...childOf(t),
      ...days.map((d) => ({
        key: d.date,
        title: Number(d.date.slice(8)),
        small: dayjs(d.date).format(days.length > 7 ? 'dd' : 'ddd'),
        hint: d.holiday ?? undefined,
        className: 'day',
        least: 5.2,
        off: d.off,
        mark: (s) => ({ 'data-status': letter(s, d) }),
        cell: (s) => (letter(s, d) ? t(`attendance.short.${letter(s, d)}`) : ''),
      })),
      ...totalsOf(t),
    ],
    foot: { name: t('attendance.presentPerDay'), ...Object.fromEntries(days.filter((d) => !d.off).map((d) => [d.date, dayTotals[d.date] || ''])) },
    // Days of two months stand under the names of their months.
    groups:
      months.length > 1
        ? [
            { key: 'before', span: 1 },
            { key: 'name', span: 1, className: 'name' },
            ...months.map((m) => ({ key: m, title: dayjs(`${m}-01`).format('MMM'), span: days.filter((d) => d.date.startsWith(m)).length })),
            { key: 'after', span: 3 },
          ]
        : undefined,
  };
}

const Share = ({ of }) => (
  <>
    {of.marked ? `${of.percent}%` : NONE}
    {of.marked > 0 && <small> {`${of.present}/${of.marked}`}</small>}
  </>
);

// Longer than a month: one column per month.
function monthsTable(data, t) {
  const { months, rows, all } = byMonth(data);
  return {
    rows,
    largest: 8.5,
    columns: [
      ...childOf(t),
      ...months.map((m) => ({
        key: m,
        title: dayjs(`${m}-01`).format('MMM'),
        className: 'month',
        least: 15.5,
        mark: (s) => lowMark(s.months[m].percent),
        cell: (s) => <Share of={s.months[m]} />,
      })),
      ...totalsOf(t),
    ],
    foot: { name: t('attendance.register.wholeClass'), ...Object.fromEntries(months.map((m) => [m, percent(all[m])])) },
  };
}

function Grid({ data }) {
  const { t } = useTranslation();
  const long = data.days.length > LONGEST_GRID;
  const table = useMemo(() => (long ? monthsTable(data, t) : daysTable(data, t)), [long, data, t]);
  return (
    <>
      <RegisterSheet title={`${data.section.name}, ${timeText(data)}`} rows={data.students} portrait={isShort(data)} {...table} />
      <Legend>{t(long ? 'attendance.register.monthsLegend' : 'attendance.registerLegend')}</Legend>
    </>
  );
}

const Word = ({ status }) => {
  const { t } = useTranslation();
  return (
    <span className={status ? 'day' : 'quiet'} data-status={status}>
      {t(status ? `attendance.status.${status}` : 'attendance.notMarked')}
    </span>
  );
};

// One day: how many came, and every child with its word.
function DayList({ data }) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const { access } = useAuth();
  const { readOnly } = useYear();
  const { mine } = useMyClasses();
  const { section, students, days } = data;
  const [{ date, off, holiday }] = days;
  const { present, leave, absent, marked } = dayCount(students, date);
  const paper = useMemo(
    () => [
      { key: 'roll', title: t('students.fields.rollNumber'), className: 'roll', width: 18, cell: (s) => s.rollNumber ?? '' },
      { key: 'name', title: t('common.name'), className: 'name' },
      { key: 'gr', title: 'GR', width: 34, cell: (s) => s.grNumber },
      {
        key: 'day',
        title: t('common.status'),
        width: 44,
        mark: (s) => s.statuses[date] && { 'data-status': s.statuses[date] },
        cell: (s) => t(s.statuses[date] ? `attendance.status.${s.statuses[date]}` : 'attendance.notMarked'),
      },
    ],
    [date, t],
  );
  if (off) return <EmptyState icon="holidays" title={holiday ? t('attendance.dayOff', { name: holiday }) : t('attendance.weeklyOff')} />;
  const sheet = can(access, 'attendance.write') && !readOnly && date <= todayISO() && mine(section.id) ? `/attendance/${section.id}?date=${date}` : null;
  if (!marked)
    return (
      <EmptyState
        icon="attendance"
        title={t('attendance.register.notTaken')}
        action={
          sheet && (
            <Button variant="contained" component={RouterLink} to={sheet}>
              {t('today.takeAttendance')}
            </Button>
          )
        }
      />
    );
  const word = (s) => <Word status={s.statuses[date]} />;
  const came = t('today.came', { present, total: marked });
  return (
    <>
      <Section
        title={came}
        note={[holiday && t('attendance.eventDay', { name: holiday }), t('attendance.register.missing', { absent, leave })].filter(Boolean).join('. ')}
        sx={{ '@media print': { display: 'none' } }}
      >
        <Box sx={{ mt: 0.5, mb: 2, maxWidth: 560 }}>
          <SignalBar present={present} leave={leave} absent={absent} />
        </Box>
        {desktop ? (
          <DataTable
            label={`${section.name}, ${timeText(data)}`}
            rows={students}
            rowKey="studentId"
            to={(s) => `/students/${s.studentId}`}
            columns={[
              { key: 'name', title: t('common.name'), cell: (s) => s.name },
              { key: 'roll', title: t('students.fields.rollNumber'), num: true, short: true, cell: (s) => s.rollNumber },
              { key: 'day', title: t('common.status'), cell: word },
            ]}
          />
        ) : (
          <Rows>
            {students.map((s) => (
              <Row
                key={s.studentId}
                to={`/students/${s.studentId}`}
                title={s.name}
                detail={s.rollNumber ? `${t('students.fields.rollNumber')} ${s.rollNumber}` : undefined}
                end={word(s)}
              />
            ))}
          </Rows>
        )}
        {sheet && (
          <Button variant="tonal" component={RouterLink} to={sheet} sx={{ mt: 2 }}>
            {t('students.openDay')}
          </Button>
        )}
      </Section>
      <RegisterSheet
        paperOnly
        portrait
        title={`${section.name}, ${timeText(data)}`}
        columns={paper}
        rows={students}
        legend={`${came}. ${t('attendance.register.missing', { absent, leave })}.`}
      />
    </>
  );
}

const FIELD = { P: 'present', L: 'leave', A: 'absent' };

// Every class in one line. `linkOf(id)`: the same time of that class.
function ClassList({ data, linkOf }) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const { sections } = data;
  const oneDay = data.from === data.to;
  const { school, columns, foot } = useMemo(() => {
    const total = { id: 'all', name: t('attendance.register.wholeSchool'), days: null, ...schoolTotal(sections) };
    const missing = (s) => s.days === 0;
    // A class without any day in that time says so, not three times 0.
    const list = [
      ['children', t('attendance.register.children'), (s) => s.children],
      !oneDay && ['days', t('attendance.register.daysTaken'), (s) => s.days ?? ''],
      ['P', t('attendance.status.P'), (s) => (missing(s) ? t('attendance.forgotten') : s.present)],
      ['L', t('attendance.status.L'), (s) => (missing(s) ? '' : s.leave)],
      ['A', t('attendance.status.A'), (s) => (missing(s) ? '' : s.absent)],
      ['%', '%', percent],
    ].filter(Boolean);
    return { school: total, columns: list, foot: Object.fromEntries([['name', total.name], ...list.map(([key, , cell]) => [key, cell(total)])]) };
  }, [sections, oneDay, t]);
  const paper = useMemo(
    () => [
      { key: 'name', title: t('students.fields.class'), className: 'name' },
      ...columns.map(([key, title, cell]) => ({ key, title, cell, least: 20, mark: key === '%' ? (s) => lowMark(s.percent) : undefined })),
    ],
    [columns, t],
  );
  if (!sections.length) return <EmptyState icon="classes" title={t('classes.noSections')} />;
  const share = (s) => (
    <Box component="b" sx={{ color: low(s.percent) ? 'error.main' : undefined }}>
      {percent(s)}
    </Box>
  );
  const rows = [...sections, school];
  const link = (s) => (s === school ? undefined : linkOf(s.id));
  return (
    <>
      <Box className="no-print">
        {desktop ? (
          <DataTable
            label={`${t('attendance.allClasses')}, ${timeText(data)}`}
            rows={rows}
            to={link}
            columns={[
              { key: 'name', title: t('students.fields.class'), cell: (s) => (s === school ? <b>{s.name}</b> : s.name) },
              ...columns.map(([key, title, cell]) => ({ key, title, num: true, short: true, cell: key === '%' ? share : cell })),
            ]}
          />
        ) : (
          <Rows>
            {rows.map((s) => (
              <Row
                key={s.id}
                to={link(s)}
                title={s.name}
                detail={
                  <>
                    {t('students.count', { count: s.children })}
                    {!oneDay && s.days > 0 && `, ${t('attendance.register.takenOn', { count: s.days })}`}
                    <br />
                    {s.days === 0 ? t('attendance.forgotten') : ['P', 'L', 'A'].map((k) => `${t(`attendance.status.${k}`)} ${s[FIELD[k]]}`).join(', ')}
                  </>
                }
                end={share(s)}
              />
            ))}
          </Rows>
        )}
      </Box>
      <RegisterSheet
        paperOnly
        title={`${t('attendance.allClasses')}, ${timeText(data)}`}
        columns={paper}
        rows={sections}
        foot={foot}
        portrait={isShort(data)}
      />
      {!oneDay && <Legend>{t('attendance.register.classesLegend')}</Legend>}
    </>
  );
}

// What the server sent decides how it is shown.
export default function RegisterView({ data, linkOf }) {
  const { t } = useTranslation();
  if (data.sections) return <ClassList data={data} linkOf={linkOf} />;
  if (!data.students.length) return <EmptyState icon="students" title={t('attendance.noStudents')} />;
  if (data.days.length === 1) return <DayList data={data} />;
  return <Grid data={data} />;
}
