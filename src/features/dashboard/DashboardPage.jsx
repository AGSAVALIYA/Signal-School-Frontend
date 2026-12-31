import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { useGet } from '../../api/hooks';
import { ListSkeleton, PageHeader, PersonRow, Query, percentTone } from '../../shared/components/ui';
import { Action, Badge, Figure, Figures, Greeting, Hero, HeroButton, Tile, Tiles, counted } from '../../shared/components/cards';
import { Row, Rows, Section, Topics } from '../../shared/components/pieces';
import ClassLines from '../../shared/components/ClassLines';
import { I } from '../../theme/icons';
import { fmtDate, fmtDay, isDayOff, todayISO } from '../../shared/utils/format';
import { can } from '../../shared/utils/permissions';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { newFor } from '../../app/nav';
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
// Beside the attendance, what the office adds most (app/nav.js); the rest is under "New" and in the menu.
const QUICK = ['/students?new=1', '/staff?new=1'];
const NONE = '–'; // a number nobody knows yet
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

// Today in numbers. While classes are missing, that is said first; on a day off nobody came and nobody is missing.
const dayOf = (today) => {
  const done = today.sections.filter(isTaken);
  const waiting = today.sections.filter(isWaiting).length;
  const sum = (key) => done.reduce((n, s) => n + (s[key] || 0), 0);
  const [present, leave, absent] = [sum('present'), sum('leave'), today.absentees.length];
  return {
    closed: isDayOff(today.holiday),
    taken: done.length,
    waiting,
    total: done.length + waiting,
    present,
    leave,
    absent,
    marked: present + leave + absent,
  };
};

// `teaching`: the year is running, so that there is a plan for this month.
function Numbers({ day, data, link, teaching }) {
  const { t } = useTranslation();
  const { counts, syllabus } = data;
  const [done, total] = ['done', 'total'].map((k) => syllabus.reduce((n, s) => n + s[k], 0));
  return (
    <Figures>
      {day && !day.closed && (
        <>
          <Figure
            to="/attendance"
            icon="attendance"
            tone={day.taken ? 'success' : 'plain'}
            label={t('dashboard.figures.came')}
            value={day.taken ? day.present : NONE}
            detail={day.taken ? t('dashboard.figures.cameOf', { total: day.marked }) : t('today.attendanceNotTaken')}
          />
          <Figure
            to="/attendance"
            icon="absent"
            shape="flower"
            tone={!day.taken ? 'plain' : day.absent ? 'error' : 'success'}
            label={t('dashboard.figures.absent')}
            value={day.taken ? day.absent : NONE}
            detail={day.taken ? t('dashboard.figures.leave', { count: day.leave }) : t('today.attendanceNotTaken')}
          />
          <Figure
            to="/attendance"
            icon={day.waiting ? 'register' : 'tick'}
            shape="sun"
            tone={day.waiting ? 'warning' : 'success'}
            label={t('dashboard.figures.missing')}
            value={day.waiting}
            detail={day.waiting ? t('dashboard.figures.missingOf', { total: day.total }) : t('dashboard.figures.missingNone')}
          />
        </>
      )}
      <Figure
        to="/students"
        icon="students"
        shape="clover"
        label={t('nav.students')}
        value={counts.students}
        detail={`${t('dashboard.classCount', { count: counts.sections })}, ${t('dashboard.teacherCount', { count: counts.teachers })}`}
      />
      <Figure
        to={link('reports.view', '/follow-ups')}
        icon="health"
        shape="flower"
        tone={counts.healthFollowUps ? 'warning' : 'plain'}
        label={t('nav.followUps')}
        value={counts.healthFollowUps}
        detail={counts.healthFollowUps ? t('dashboard.figures.doctor') : t('dashboard.now.nothing')}
      />
      {teaching && (
        <Figure
          to="/syllabus"
          icon="syllabus"
          tone="tertiary"
          label={t('today.topicsMonth')}
          value={total ? `${Math.round((100 * done) / total)}%` : NONE}
          detail={total ? t('syllabus.monthText', { done, total }) : t('syllabus.nothing')}
        />
      )}
    </Figures>
  );
}

// The attendance of every class.
function Today({ today, day }) {
  const { t } = useTranslation();
  if (day.closed) return null;
  const { taken, total } = day;
  return (
    <Stack sx={{ gap: 2 }}>
      {today.holiday && <Alert severity="info">{t('today.eventDay', { name: today.holiday.name })}</Alert>}
      <Section title={taken < total || !taken ? t('dashboard.attendanceOf', { done: taken, total }) : t('dashboard.attendanceAll')}>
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
function Setup({ setup, sections, access }) {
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
        {can(access, perm) && (
          <HeroButton component={RouterLink} to={linkOf(next, to, sections)}>
            {t('dashboard.doThis')}
          </HeroButton>
        )}
      </Hero>
      <Rows sx={{ mt: 1 }}>
        {SETUP.filter(([k]) => k !== next).map(([k, link, need]) => (
          <Row
            key={k}
            to={!setup[k] && can(access, need) ? linkOf(k, link, sections) : undefined}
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
  const { access } = useAuth();
  const { current, next, phase } = useYear();
  const manage = can(access, 'years.manage') && phase === 'running';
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
    data.counts.withoutClass > 0 && can(access, 'years.manage') && (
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
    !settingUp && can(access, 'structure.manage') && data.counts.withoutTeacher > 0 && (
      <Row key="teacher" to="/classes" icon="staff" wait title={t('dashboard.withoutTeacher', { count: data.counts.withoutTeacher })} />
    ),
    !settingUp && can(access, 'structure.manage') && data.counts.withoutSubjects > 0 && (
      <Row key="subjects" to="/classes" icon="classes" wait title={t('dashboard.withoutSubjects', { count: data.counts.withoutSubjects })} />
    ),
    settingUp && data.counts.healthFollowUps > 0 && (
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
      <Row
        key="birthday"
        data-find="birthdays"
        icon="birthday"
        title={t('dashboard.birthdays')}
        detail={birthdays.map((b) => `${b.name} (${b.sectionName})`).join(', ')}
      />
    ),
  ].filter(Boolean);
  return lines.length > 0 && <Rows>{lines}</Rows>;
}

// Who is greeted, how the school stands in one sentence, and what the office does most.
function Welcome({ day, today, running, settingUp }) {
  const { t } = useTranslation();
  const { me, access } = useAuth();
  const { readOnly } = useYear();
  const holiday = today?.holiday;
  const note = settingUp
    ? t('dashboard.setupTitle')
    : !running
      ? undefined
      : day.closed
        ? `${holiday.type === 'weekly_off' ? t('today.weeklyOff') : t('today.holiday', { name: holiday.name })}. ${t('dashboard.closedToday')}`
        : day.waiting
          ? t('dashboard.now.waiting', { count: day.waiting })
          : day.taken
            ? t('dashboard.now.done')
            : undefined;
  const attendance = !settingUp && running && !day.closed;
  return (
    <Greeting date={today?.date && fmtDay(today.date)} title={t('today.greeting', { name: me.name.split(' ')[0] })} tab={t('nav.today')} note={note}>
      {attendance && (
        <Action primary to="/attendance" icon="attendance">
          {t('nav.attendance')}
        </Action>
      )}
      {!settingUp &&
        newFor(access, readOnly)
          .filter((n) => QUICK.includes(n.to))
          .map((n) => (
            <Action key={n.to} to={n.to} icon={n.icon} small={n.to !== QUICK[0]}>
              {t(n.key)}
            </Action>
          ))}
    </Greeting>
  );
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const q = useGet('/dashboard');
  const { access } = useAuth();
  const { isPast, selected, phase } = useYear();
  const link = (perm, to) => (can(access, perm) ? to : undefined);
  return (
    <>
      {isPast && <PageHeader title={selected.name} />}
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) => {
          const { today, counts } = data;
          const settingUp = !isPast && SETUP.some(([k]) => !data.setup[k]);
          const running = !isPast && phase === 'running' && today?.sections.length > 0;
          const day = running && dayOf(today);
          const teaching = !isPast && phase === 'running';
          const planned = teaching ? data.syllabus.filter((s) => s.total > 0 || s.late > 0) : [];
          return (
            <>
              {!isPast && <Welcome day={day} today={today} running={running} settingUp={settingUp} />}
              {!isPast && !settingUp && <Numbers day={day} data={data} link={link} teaching={teaching} />}
              {/* On a computer: the classes on the left, what to follow up on the right. */}
              <Box
                sx={{
                  display: 'grid',
                  columnGap: 3,
                  rowGap: 4,
                  mt: isPast ? 0 : { xs: 3, md: 4 },
                  alignItems: 'start',
                  gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
                }}
              >
                <Stack sx={{ gap: 4 }}>
                  {settingUp && <Setup setup={data.setup} sections={today?.sections} access={access} />}
                  {!settingUp && <YearPhase />}
                  {running && <Today today={today} day={day} />}
                  {data.trend.length > 0 && (
                    <Section title={t('dashboard.trend')}>
                      <div data-find="trend">
                        <Trend rows={data.trend} />
                      </div>
                    </Section>
                  )}
                  {planned.length > 0 && (
                    <Section title={t('dashboard.syllabusProgress')}>
                      <Rows
                        data-find="taught"
                        sx={{
                          '& .row': { minHeight: 48, flexWrap: 'wrap', rowGap: 0 },
                          '& .main': { flex: '0 0 28%' },
                          '& .light': { flex: 1 },
                          '& .end': { minWidth: 44 },
                          // Under the line of the class, across the whole row.
                          '& small': { order: 1, flex: '0 0 100%', color: 'warning.dark', fontWeight: 600 },
                        }}
                      >
                        {planned.map((s) => (
                          <Row key={s.sectionId} to={`/syllabus?sectionId=${s.sectionId}`} title={s.sectionName}>
                            <span className="light">
                              <Topics aria-hidden done={s.done} total={s.total} />
                            </span>
                            <span className="end">{s.total ? `${s.percent}%` : NONE}</span>
                            {s.late > 0 && <small>{t('syllabus.lateText', { count: s.late })}</small>}
                          </Row>
                        ))}
                      </Rows>
                    </Section>
                  )}
                  {isPast && <SchoolFigures counts={counts} link={link} />}
                </Stack>
                <Stack sx={{ gap: 4 }}>
                  {!isPast && <ToDo data={data} birthdays={data.birthdays} settingUp={settingUp} />}
                  {data.consecutiveAbsences?.length > 0 && !isPast && (
                    <Section title={t('dashboard.streakTitle')} note={t('dashboard.streakHelp')}>
                      <div data-find="streak">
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
                      </div>
                    </Section>
                  )}
                  {!isPast && data.trend.length > 0 && data.atRisk.length > 0 && (
                    <Section title={t('dashboard.atRisk')} note={t('dashboard.atRiskHelp')}>
                      <div data-find="at-risk">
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
                      </div>
                    </Section>
                  )}
                  <InstallCard dismissible />
                </Stack>
              </Box>
            </>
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
