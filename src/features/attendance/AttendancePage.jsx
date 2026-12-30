import { Navigate } from 'react-router';
import { Alert, Box, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { isStaff } from '../../shared/utils/permissions';
import { EmptyState, ListSkeleton, PageHeader, PersonRow, Query } from '../../shared/components/ui';
import { Row, Rows, Section } from '../../shared/components/pieces';
import ClassLines from '../../shared/components/ClassLines';
import { fmtDate, fmtDay, isDayOff } from '../../shared/utils/format';
import { HolidayNote } from '../today/TodayPage';
import { YearPhase } from '../years/YearPhase';
import ForgottenRow from './ForgottenRow';
import { isTaken, isWaiting, useSchoolDay } from './schoolDay';

// Whose attendance is missing today, how every class did, and who is absent. The office sees the whole school, teachers
// their own classes; a teacher with one class is taken straight to its sheet.
export default function AttendancePage() {
  const { t } = useTranslation();
  const { role } = useAuth();
  const { phase, isPast, selected } = useYear();
  // Between two years, and in every year but the current one, there is no "today".
  const noSchool = isPast || phase === 'over' || phase === 'before';
  const office = isStaff(role) || role === 'clerk';
  const q = useSchoolDay(office ? '/attendance/today' : '/today');
  const planned = selected?.status === 'planned';
  if (!office && !planned && q.data?.data.sections.length === 1) return <Navigate to={`/attendance/${q.data.data.sections[0].id}`} replace />;
  return (
    <>
      <PageHeader title={t('nav.attendance')} subtitle={q.data?.data.date && !isPast ? fmtDay(q.data.data.date) : undefined} />
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) => {
          const absent = data.absentees;
          const done = data.sections.filter(isTaken).length;
          const total = done + data.sections.filter(isWaiting).length;
          const forgotten = data.sections.filter((s) => s.missed?.length);
          if (planned) return <Alert severity="info">{t('year.before', { name: selected.name, date: fmtDate(selected.startDate) })}</Alert>;
          if (!data.sections.length)
            return office ? (
              <EmptyState icon="classes" title={t('classes.noSections')} />
            ) : (
              <EmptyState icon="classes" title={t('today.noClasses')} text={t('today.noClassesText')} />
            );
          return (
            <Box
              sx={{
                display: 'grid',
                columnGap: 6,
                rowGap: 4,
                alignItems: 'start',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: absent && 'repeat(2, minmax(0, 1fr))' },
              }}
            >
              <Stack sx={{ gap: 2.5 }}>
                {noSchool ? <YearPhase /> : <HolidayNote holiday={data.holiday} />}
                <Section
                  title={
                    noSchool ? t('attendance.byClass') : done === total && total > 0 ? t('attendance.allTaken') : t('attendance.classesTaken', { done, total })
                  }
                >
                  <ClassLines sections={data.sections} dayOff={noSchool || isDayOff(data.holiday)} />
                </Section>
                {forgotten.length > 0 && (
                  <Section title={t('attendance.forgottenTitle')}>
                    <Rows data-find="forgotten">
                      {forgotten.map((s) => (
                        <ForgottenRow key={s.id} section={s} named />
                      ))}
                    </Rows>
                  </Section>
                )}
                <Rows>
                  <Row to="/attendance/register" icon="register" title={t('attendance.registerTitle')} detail={t('attendance.registerText')} />
                </Rows>
              </Stack>
              {absent && done > 0 && !noSchool && (
                <Section title={t('dashboard.absentees', { count: absent.length })}>
                  {absent.length ? (
                    <Rows data-find="absent">
                      {absent.map((a) => (
                        <PersonRow key={a.id} photo={a.thumbUrl} name={a.name} to={`/students/${a.id}`} detail={a.sectionName} />
                      ))}
                    </Rows>
                  ) : (
                    <Typography data-find="absent" sx={{ color: 'success.main', fontWeight: 600 }}>
                      {t('attendance.nobodyAbsent')}
                    </Typography>
                  )}
                </Section>
              )}
            </Box>
          );
        }}
      </Query>
    </>
  );
}
