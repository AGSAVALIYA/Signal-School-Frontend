import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { useGet } from '../../api/hooks';
import { ListSkeleton, PageHeader, PersonRow, Query, percentTone } from '../../shared/components/ui';
import { Badge, Hero, HeroButton, Tile, Tiles, counted } from '../../shared/components/cards';
import { Row, Rows, Section, SignalBar, Topics } from '../../shared/components/pieces';
import ClassLines from '../../shared/components/ClassLines';
import { I } from '../../theme/icons';
import { fmtDate, fmtDay, isDayOff, todayISO } from '../../shared/utils/format';
import { can } from '../../shared/utils/permissions';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import InstallCard from '../../shared/components/InstallCard';
import { YearPhase } from '../years/YearPhase';
import { isTaken, isWaiting } from '../attendance/schoolDay';

// First-time setup: what is needed, where it is done, and who may do it. Subjects and the class teacher are chosen on the
// page of a class: `linkOf` leads straight to the first one.
const SETUP = [
  ['year', '/years', 'years.manage'],
  ['grades', '/classes?tab=grades', 'structure.manage'],
  ['sections', '/classes', 'structure.manage'],
  ['subjects', '/classes', 'structure.manage'],
  ['teachers', '/staff', 'users.manage'],
  ['classTeacher', '/classes', 'users.manage'],
  ['students', '/students', 'students.import'],
];
const SHOWN = 5;
const WARN_DAYS = 45;

function Trend({ rows }) {
  const { t } = useTranslation();
  const days = rows.map((r) => ({ ...r, pct: r.marked ? Math.round((100 * r.present) / r.marked) : 0 }));
  return (
    <Stack
      direction="row"
      // All days fit on a small phone, also with large letters.
      sx={{ gap: 0.25, alignItems: 'flex-end', height: 150, borderBottom: 1, borderColor: 'divider', '& p': { fontSize: 'min(0.85rem, 3.4vw)' } }}
      role="img"
      aria-label={`${t('dashboard.trend')}: ${days.map((r) => `${fmtDate(r.date)} ${r.pct}%`).join(', ')}`}
    >
      {days.map((r) => (
        <Stack key={r.date} sx={{ alignItems: 'center', minWidth: 0, flex: 1 }} title={`${fmtDate(r.date)}: ${r.pct}%`}>
          <Typography sx={{ fontWeight: 600 }}>{r.pct}</Typography>
          <Box
            sx={{
              width: '78%',
              maxWidth: 36,
              height: `${r.pct}px`,
              bgcolor: `${percentTone(r.pct)}.main`,
              borderRadius: '8px 8px 0 0',
              transformOrigin: '50% 100%',
              animation: 'fill-y .7s cubic-bezier(0.38, 1.21, 0.22, 1) backwards',
            }}
          />
          <Typography sx={{ color: 'text.secondary', fontWeight: r.date === todayISO() ? 700 : 400 }}>{dayjs(r.date).format('D')}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}

// The first children of a long list, the rest on demand.
function Children({ rows, render }) {
  const { t } = useTranslation();
  const [all, setAll] = useState(false);
  return (
    <>
      <Rows>{(all ? rows : rows.slice(0, SHOWN)).map(render)}</Rows>
      {rows.length > SHOWN && (
        <Button onClick={() => setAll((a) => !a)} aria-expanded={all} sx={{ mt: 0.5, ml: -2.25 }}>
          {all ? t('dashboard.showFewer') : t('dashboard.showAll', { count: rows.length })}
        </Button>
      )}
    </>
  );
}

// How many came and how many did not, then the attendance of every class.
function Today({ today }) {
  const { t } = useTranslation();
  if (isDayOff(today.holiday))
    return (
      <Alert severity="info" icon={<I.holidays />}>
        <b>{today.holiday.type === 'weekly_off' ? t('today.weeklyOff') : t('today.holiday', { name: today.holiday.name })}</b>. {t('dashboard.closedToday')}
      </Alert>
    );
  const done = today.sections.filter(isTaken);
  const total = done.length + today.sections.filter(isWaiting).length;
  const sum = (key) => done.reduce((n, s) => n + (s[key] || 0), 0);
  const [present, leave, absent] = [sum('present'), sum('leave'), today.absentees.length];
  const soFar = done.length > 0 && done.length < total;
  return (
    <Stack sx={{ gap: 3 }}>
      {today.holiday && <Alert severity="info">{t('today.eventDay', { name: today.holiday.name })}</Alert>}
      {done.length > 0 && (
        <Hero
          level="p"
          title={present}
          titleSize="min(4.5rem, 21vw)"
          note={t(soFar ? 'dashboard.presentSoFar' : 'dashboard.presentToday')}
          badge={<Badge to="/attendance" value={absent} label={t('attendance.status.A')} shape="sun" tone={absent ? 'error' : 'success'} size="7.6rem" />}
        >
          <SignalBar present={present} leave={leave} absent={absent} />
        </Hero>
      )}
      <Section title={soFar || !done.length ? t('dashboard.attendanceOf', { done: done.length, total }) : t('dashboard.attendanceAll')}>
        <ClassLines sections={today.sections} />
      </Section>
    </Stack>
  );
}

const linkOf = (key, to, sections = []) => {
  const first = { subjects: sections[0], classTeacher: sections.find((s) => !s.teacherName) }[key];
  return first ? `/classes/${first.id}` : to;
};

// First-time setup. The steps build on each other, so the first open one is the one to do now; the others wait below it.
function Setup({ setup, sections, role }) {
  const { t } = useTranslation();
  const [next, to, perm] = SETUP.find(([k]) => !setup[k]);
  return (
    <Section title={t('dashboard.setupTitle')}>
      <Hero
        level="h3"
        title={t(`dashboard.setup.${next}`)}
        titleSize="1.8rem"
        note={t('dashboard.setupNext')}
        badge={<Badge value={`${SETUP.findIndex(([k]) => k === next) + 1}/${SETUP.length}`} size="5.6rem" />}
      >
        {can(role, perm) && (
          <HeroButton component={RouterLink} to={linkOf(next, to, sections)}>
            {t('dashboard.doThis')}
          </HeroButton>
        )}
      </Hero>
      <Rows sx={{ mt: 1 }}>
        {SETUP.filter(([k]) => k !== next).map(([k, link, need]) => (
          <Row
            key={k}
            to={!setup[k] && can(role, need) ? linkOf(k, link, sections) : undefined}
            face={<span className="icon">{setup[k] ? <I.done color="success" titleAccess={t('common.done')} /> : <I.todo color="disabled" />}</span>}
            title={t(`dashboard.setup.${k}`)}
          />
        ))}
      </Rows>
    </Section>
  );
}

// What else wants to be done: one line each, the line opens the screen for it.
function ToDo({ data, birthdays, settingUp }) {
  const { t } = useTranslation();
  const { role } = useAuth();
  const { current, next, phase } = useYear();
  const manage = can(role, 'years.manage') && phase === 'running';
  const ends = manage && dayjs(current.endDate).diff(dayjs(todayISO()), 'day');
  const forgotten = data.today?.sections.filter((s) => s.missed?.length) ?? [];
  const lines = [
    forgotten.length > 0 && (
      <Row
        key="forgotten"
        to="/attendance"
        icon="attendance"
        wait
        title={t('attendance.missedClasses', { count: forgotten.length })}
        detail={forgotten.map((s) => s.name).join(', ')}
      />
    ),
    data.counts.withoutClass > 0 && can(role, 'years.manage') && (
      <Row
        key="class"
        to={`/years/${data.year.id}/children`}
        icon="students"
        wait
        title={t('years.withoutClass', { count: data.counts.withoutClass })}
        detail={t('years.chooseClasses')}
      />
    ),
    // Nobody takes the attendance of a class without a class teacher, and nobody can enter marks without subjects.
    !settingUp && can(role, 'structure.manage') && data.counts.withoutTeacher > 0 && (
      <Row key="teacher" to="/classes" icon="staff" wait title={t('dashboard.withoutTeacher', { count: data.counts.withoutTeacher })} />
    ),
    !settingUp && can(role, 'structure.manage') && data.counts.withoutSubjects > 0 && (
      <Row key="subjects" to="/classes" icon="classes" wait title={t('dashboard.withoutSubjects', { count: data.counts.withoutSubjects })} />
    ),
    data.counts.healthFollowUps > 0 && (
      <Row key="health" to="/follow-ups" icon="health" title={t('health.followUpsAlert', { count: data.counts.healthFollowUps })} />
    ),
    manage &&
      ends <= WARN_DAYS &&
      (next ? (
        <Row
          key="year"
          to="/years"
          icon="years"
          title={t('dashboard.yearReady', { name: next.name })}
          detail={t('years.startsBy', { date: fmtDate(next.startDate) })}
        />
      ) : (
        <Row key="year" to="/years/new" icon="years" title={t('dashboard.yearEnds', { name: current.name, count: ends })} />
      )),
    birthdays.length > 0 && (
      <Row key="birthday" icon="birthday" title={t('dashboard.birthdays')} detail={birthdays.map((b) => `${b.name} (${b.sectionName})`).join(', ')} />
    ),
  ].filter(Boolean);
  return lines.length > 0 && <Rows>{lines}</Rows>;
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const q = useGet('/dashboard');
  const { role } = useAuth();
  const { isPast, selected, phase } = useYear();
  const title = isPast ? selected.name : t('nav.today');
  const link = (perm, to) => (can(role, perm) ? to : undefined);
  const date = q.data?.data.today?.date;
  return (
    <>
      <PageHeader title={title} subtitle={date && !isPast ? fmtDay(date) : undefined} />
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) => {
          const { today, counts } = data;
          const settingUp = !isPast && SETUP.some(([k]) => !data.setup[k]);
          const taught = data.syllabus.filter((s) => s.total > 0);
          return (
            // On a computer: today on the left, what to follow up on the right.
            <Box
              sx={{
                display: 'grid',
                columnGap: 3,
                rowGap: 4,
                alignItems: 'start',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
              }}
            >
              <Stack sx={{ gap: 4 }}>
                {settingUp && <Setup setup={data.setup} sections={today?.sections} role={role} />}
                {!settingUp && <YearPhase />}
                {today?.sections.length > 0 && !isPast && phase === 'running' && <Today today={today} />}
                {data.trend.length > 0 && (
                  <Section title={t('dashboard.trend')}>
                    <Trend rows={data.trend} />
                  </Section>
                )}
                {isPast && <SchoolFigures counts={counts} link={link} />}
              </Stack>
              <Stack sx={{ gap: 4 }}>
                {!isPast && <ToDo data={data} birthdays={data.birthdays} settingUp={settingUp} />}
                {data.consecutiveAbsences?.length > 0 && !isPast && (
                  <Section title={t('dashboard.streakTitle')} note={t('dashboard.streakHelp')}>
                    <Children
                      rows={data.consecutiveAbsences}
                      render={(s) => (
                        <PersonRow
                          key={s.id}
                          photo={s.thumbUrl}
                          name={s.name}
                          to={`/students/${s.id}`}
                          tag={t('dashboard.daysChip', { count: s.days })}
                          detail={s.sectionName}
                        />
                      )}
                    />
                  </Section>
                )}
                {!isPast && data.trend.length > 0 && data.atRisk.length > 0 && (
                  <Section title={t('dashboard.atRisk')} note={t('dashboard.atRiskHelp')}>
                    <Children
                      rows={data.atRisk}
                      render={(s) => (
                        <PersonRow
                          key={s.id}
                          photo={s.thumbUrl}
                          name={s.name}
                          to={`/students/${s.id}`}
                          tag={t('dashboard.cameShare', { percent: s.percent })}
                          tone={percentTone(s.percent)}
                          detail={s.sectionName}
                        />
                      )}
                    />
                  </Section>
                )}
                {taught.length > 0 && (
                  <Section title={t('dashboard.syllabusProgress')}>
                    <Rows sx={{ '& .row': { minHeight: 48 }, '& .main': { flex: '0 0 28%' }, '& .light': { flex: 1 }, '& .end': { minWidth: 44 } }}>
                      {taught.map((s) => (
                        <Row key={s.sectionId} to={`/syllabus?sectionId=${s.sectionId}`} title={s.sectionName}>
                          <span className="light">
                            <Topics aria-hidden done={s.done} total={s.total} />
                          </span>
                          <span className="end">{`${s.percent}%`}</span>
                        </Row>
                      ))}
                    </Rows>
                  </Section>
                )}
                {!isPast && !settingUp && <SchoolFigures counts={counts} link={link} />}
                <InstallCard dismissible />
              </Stack>
            </Box>
          );
        }}
      </Query>
    </>
  );
}

function SchoolFigures({ counts, link }) {
  const { t } = useTranslation();
  return (
    <Section title={t('dashboard.school')}>
      <Tiles>
        <Tile to="/students" icon="students" tone="tertiary" {...counted(t('students.count', { count: counts.students }), counts.students)} />
        <Tile
          to={link('users.manage', '/staff')}
          icon="staff"
          shape="flower"
          {...counted(t('dashboard.teacherCount', { count: counts.teachers }), counts.teachers)}
        />
        <Tile
          to={link('structure.manage', '/classes')}
          icon="classes"
          shape="sun"
          tone="tertiary"
          {...counted(t('dashboard.classCount', { count: counts.sections }), counts.sections)}
        />
      </Tiles>
    </Section>
  );
}
