import { useState } from 'react';
import { Alert, Box, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { EmptyState, PageHeader, Query } from '../../shared/components/ui';
import { Badge, Hero, HeroButton, Tile, Tiles, counted } from '../../shared/components/cards';
import { Row, Rows, Section, SignalBar } from '../../shared/components/pieces';
import InstallCard from '../../shared/components/InstallCard';
import SubjectRows from '../../shared/components/SubjectRows';
import { fmtDay, fmtTime, isDayOff } from '../../shared/utils/format';
import { I } from '../../theme/icons';
import ForgottenRow from '../attendance/ForgottenRow';
import { isWaiting, useSchoolDay, useSheetsAhead } from '../attendance/schoolDay';
import ClassNoteDialog from '../diary/ClassNoteDialog';
import { YearPhase } from '../years/YearPhase';

// What the school calendar says about today.
export function HolidayNote({ holiday }) {
  const { t } = useTranslation();
  if (!holiday) return null;
  const text = holiday.type === 'weekly_off' ? t('today.weeklyOff') : t(isDayOff(holiday) ? 'today.holiday' : 'today.eventDay', { name: holiday.name });
  return <Alert severity="info">{text}</Alert>;
}

// How the attendance of a class stands: still to take (with the big button when it is `now` the thing to do), taken (green,
// with how many came), or not asked for on a day off.
function ClassCard({ s, now, dayOff, noSchool }) {
  const { t } = useTranslation();
  const to = `/attendance/${s.id}`;
  const children = <Badge {...counted(t('students.count', { count: s.strength }), s.strength)} tone={dayOff || now ? 'primary' : 'warning'} />;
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
  if (!now) return <Hero to={to} tone="warning" title={s.name} note={t('today.attendanceNotTaken')} badge={children} />;
  return (
    <Hero title={s.name} note={t('today.attendanceNotTaken')} badge={children}>
      <HeroButton component={RouterLink} to={to} startIcon={<I.attendance />}>
        {t('today.takeAttendance')}
      </HeroButton>
    </Hero>
  );
}

// One class of the teacher: its attendance today, the days that were forgotten, its children, its diary. `now`: its
// attendance is the thing to do. `noSchool`: between two years there is no attendance to take at all.
function MyClass({ s, onNote, ...day }) {
  const { t } = useTranslation();
  return (
    <Box component="section" aria-label={s.name} sx={{ display: 'grid', gap: 1 }}>
      <ClassCard s={s} {...day} />
      {s.missed?.length > 0 && (
        <Rows>
          <ForgottenRow section={s} />
        </Rows>
      )}
      <Tiles>
        <Tile to={`/students?sectionId=${s.id}`} icon="students" tone="tertiary" shape="clover" label={t('today.childrenIn', { name: s.name })} />
        {onNote && <Tile onClick={() => onNote(s)} icon="note" shape="flower" label={t('today.classNote')} />}
      </Tiles>
    </Box>
  );
}

// The teacher's home: what to do today, then the topics they teach.
export default function TodayPage() {
  const { t } = useTranslation();
  const { me } = useAuth();
  const { phase, isPast, readOnly } = useYear();
  const q = useSchoolDay('/today');
  useSheetsAhead(isPast ? undefined : q.data?.data);
  const [note, setNote] = useState(null);
  return (
    <Query q={q}>
      {({ data }) => {
        // Also in another year than the current one: its attendance is under Attendance, day by day.
        const noSchool = isPast || phase === 'over' || phase === 'before';
        const dayOff = noSchool || isDayOff(data.holiday);
        // What waits comes first, and the first of it gets the big button (one at a time).
        const sections = dayOff ? data.sections : [...data.sections].sort((a, b) => Number(isWaiting(b)) - Number(isWaiting(a)));
        const next = dayOff ? undefined : sections.find(isWaiting)?.id;
        const several = sections.length > 1;
        return (
          <>
            <PageHeader
              title={t('today.greeting', { name: me.name.split(' ')[0] })}
              tabTitle={t('nav.today')}
              subtitle={isPast ? undefined : fmtDay(data.date)}
              help={t('help.today')}
            />
            {!data.year ? (
              <EmptyState icon="years" title={t('today.noYear')} />
            ) : (
              <Box
                sx={{
                  display: 'grid',
                  gap: { xs: 3, md: 5 },
                  alignItems: 'start',
                  gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
                }}
              >
                <Stack sx={{ gap: 3 }}>
                  {noSchool ? <YearPhase /> : <HolidayNote holiday={data.holiday} />}
                  {sections.map((s) => (
                    <MyClass key={s.id} s={s} now={s.id === next} dayOff={dayOff} noSchool={noSchool} onNote={readOnly || isPast ? undefined : setNote} />
                  ))}
                  {!sections.length && <EmptyState icon="classes" title={t('today.noClasses')} text={t('today.noClassesText')} />}
                  <InstallCard dismissible />
                </Stack>
                <Stack sx={{ gap: 3 }}>
                  {data.subjects.length > 0 && (
                    <Section title={t('today.topicsTaught')}>
                      <SubjectRows subjects={data.subjects.map((s) => ({ ...s, className: several ? s.sectionName : undefined }))} />
                    </Section>
                  )}
                  <Rows>
                    <Row to="/follow-ups" icon="health" title={t('nav.followUps')} />
                  </Rows>
                </Stack>
              </Box>
            )}
            {note && <ClassNoteDialog section={note} onClose={() => setNote(null)} />}
          </>
        );
      }}
    </Query>
  );
}
