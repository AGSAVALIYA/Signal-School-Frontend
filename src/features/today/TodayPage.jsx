import { useState } from 'react';
import { Alert, Box, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { EmptyState, Query } from '../../shared/components/ui';
import { Action, Badge, Greeting, Hero, Tile, Tiles, counted } from '../../shared/components/cards';
import { Row, Rows, SignalBar } from '../../shared/components/pieces';
import InstallCard from '../../shared/components/InstallCard';
import { can } from '../../shared/utils/permissions';
import { fmtDay, fmtTime, isDayOff } from '../../shared/utils/format';
import ForgottenRow from '../attendance/ForgottenRow';
import { isWaiting, useSchoolDay, useSheetsAhead } from '../attendance/schoolDay';
import ClassNoteDialog from '../diary/ClassNoteDialog';
import { YearPhase } from '../years/YearPhase';
import TopicsThisMonth from './TopicsThisMonth';

// What the school calendar says about today.
export function HolidayNote({ holiday }) {
  const { t } = useTranslation();
  if (!holiday) return null;
  const text = holiday.type === 'weekly_off' ? t('today.weeklyOff') : t(isDayOff(holiday) ? 'today.holiday' : 'today.eventDay', { name: holiday.name });
  return <Alert severity="info">{text}</Alert>;
}

// How the attendance of a class stands: still to take, taken (green, with how many came), or not asked for on a day off.
function ClassCard({ s, dayOff, noSchool }) {
  const { t } = useTranslation();
  const to = `/attendance/${s.id}`;
  const children = <Badge {...counted(t('students.count', { count: s.strength }), s.strength)} tone={dayOff ? 'primary' : 'warning'} />;
  if (s.submittedAt) {
    const [present, absent, leave] = [s.present || 0, s.absent || 0, s.leave || 0];
    return (
      <Hero
        to={to}
        tone={s.onPhone ? 'warning' : 'success'}
        title={s.name}
        note={t('today.came', { present, total: present + absent + leave })}
        badge={<Badge icon={s.onPhone ? 'offline' : 'tick'} shape="sun" tone={s.onPhone ? 'warning' : 'success'} />}
      >
        <SignalBar present={present} leave={leave} absent={absent} />
        <span style={{ display: 'block', marginTop: 8 }}>
          {s.onPhone ? t('attendance.offlineQueued') : t('attendance.savedAtLocked', { time: fmtTime(s.submittedAt) })}
        </span>
      </Hero>
    );
  }
  if (noSchool || !isWaiting(s)) return <Hero tone="plain" title={s.name} badge={children} />;
  if (dayOff) return <Hero to={to} tone="plain" title={s.name} note={t('today.takeAttendance')} badge={children} />;
  return <Hero to={to} tone="warning" title={s.name} note={t('today.attendanceNotTaken')} badge={children} />;
}

// One class of the teacher: its attendance today, the days that were forgotten, its children, its diary. `asked`: the greeting
// asks for this attendance already. `noSchool`: between two years there is no attendance to take at all.
function MyClass({ s, onNote, asked, ...day }) {
  const { t } = useTranslation();
  return (
    <Box component="section" aria-label={s.name} sx={{ display: 'grid', gap: 1 }}>
      {!asked && <ClassCard s={s} {...day} />}
      {s.missed?.length > 0 && (
        <Rows>
          <ForgottenRow section={s} />
        </Rows>
      )}
      <Tiles>
        <Tile
          to={`/students?sectionId=${s.id}`}
          icon="students"
          tone="tertiary"
          shape="clover"
          value={asked ? s.strength : undefined}
          label={t('today.childrenIn', { name: s.name })}
        />
        {onNote && (
          <Box data-find="class-diary" sx={{ display: 'grid' }}>
            <Tile onClick={() => onNote(s)} icon="note" shape="flower" label={t('today.classNote')} />
          </Box>
        )}
      </Tiles>
    </Box>
  );
}

// The teacher's home: the greeting says what to do now and has the button for it, then the classes and the topics of this month.
export default function TodayPage() {
  const { t } = useTranslation();
  const { me, access } = useAuth();
  const takes = can(access, 'attendance.write');
  const { phase, isPast, readOnly } = useYear();
  const q = useSchoolDay('/today');
  useSheetsAhead(isPast ? undefined : q.data?.data);
  const [diary, setDiary] = useState(null);
  return (
    <Query q={q}>
      {({ data }) => {
        // Also in another year than the current one: its attendance is under Attendance, day by day.
        const noSchool = isPast || phase === 'over' || phase === 'before';
        const dayOff = noSchool || isDayOff(data.holiday);
        // What waits comes first, and the first of it is what the greeting asks for (one at a time).
        const sections = dayOff ? data.sections : [...data.sections].sort((a, b) => Number(isWaiting(b)) - Number(isWaiting(a)));
        const waiting = dayOff || !takes ? [] : sections.filter(isWaiting);
        const next = waiting[0];
        const several = sections.length > 1;
        const note = next
          ? waiting.length > 1
            ? t('dashboard.now.waiting', { count: waiting.length })
            : t('today.now.one', { name: next.name })
          : !dayOff && sections.some((s) => s.submittedAt)
            ? t('today.now.done')
            : undefined;
        return (
          <>
            <Greeting
              date={isPast ? undefined : fmtDay(data.date)}
              title={t('today.greeting', { name: me.name.split(' ')[0] })}
              tab={t('nav.today')}
              note={note}
              help={t('help.today')}
            >
              {next && (
                <Action primary to={`/attendance/${next.id}`} icon="attendance">
                  {several ? t('today.takeFor', { name: next.name }) : t('today.takeAttendance')}
                </Action>
              )}
            </Greeting>
            {!data.year ? (
              <EmptyState icon="years" title={t('today.noYear')} />
            ) : (
              <Box
                sx={{
                  display: 'grid',
                  gap: { xs: 3, md: 5 },
                  alignItems: 'start',
                  gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
                }}
              >
                <Stack sx={{ gap: 3 }}>
                  {noSchool ? <YearPhase /> : <HolidayNote holiday={data.holiday} />}
                  {sections.map((s) => (
                    <MyClass
                      key={s.id}
                      s={s}
                      asked={!several && s === next}
                      dayOff={dayOff}
                      noSchool={noSchool}
                      onNote={readOnly || isPast || !can(access, 'diary.write') ? undefined : setDiary}
                    />
                  ))}
                  {!sections.length && <EmptyState icon="classes" title={t('today.noClasses')} text={t('today.noClassesText')} />}
                  <InstallCard dismissible />
                </Stack>
                <Stack sx={{ gap: 3 }}>
                  {!noSchool && data.subjects.length > 0 && <TopicsThisMonth subjects={data.subjects} several={several} />}
                  <Rows>
                    <Row to="/books" icon="books" title={t('nav.books')} />
                    <Row to="/follow-ups" icon="health" title={t('nav.followUps')} />
                  </Rows>
                </Stack>
              </Box>
            )}
            {diary && <ClassNoteDialog section={diary} onClose={() => setDiary(null)} />}
          </>
        );
      }}
    </Query>
  );
}
