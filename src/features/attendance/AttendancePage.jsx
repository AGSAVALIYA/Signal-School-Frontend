import { Navigate } from 'react-router';
import { Box, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { isStaff } from '../../shared/utils/permissions';
import { EmptyState, ListSkeleton, PageHeader, PersonRow, Query } from '../../shared/components/ui';
import { Row, Rows, Section } from '../../shared/components/register';
import ClassLines from '../../shared/components/ClassLines';
import ContactButtons from '../../shared/components/ContactButtons';
import { fmtDate, fmtDay, isDayOff } from '../../shared/utils/format';
import { HolidayNote } from '../today/TodayPage';
import { YearPhase } from '../years/YearPhase';
import ForgottenRow from './ForgottenRow';

// Whose attendance is missing today, how every class did, and whom to call. The office sees the whole school, teachers
// their own classes; a teacher with one class is taken straight to its sheet.
export default function AttendancePage() {
  const { t } = useTranslation();
  const { role, school } = useAuth();
  const { phase } = useYear();
  const noSchool = phase === 'over' || phase === 'before';
  const office = isStaff(role) || role === 'clerk';
  const q = useGet(office ? '/attendance/today' : '/today');
  if (!office && q.data?.data.sections.length === 1) return <Navigate to={`/attendance/${q.data.data.sections[0].id}`} replace />;
  return (
    <>
      <PageHeader title={t('nav.attendance')} subtitle={q.data?.data.date ? fmtDay(q.data.data.date) : undefined} />
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) => {
          const absent = data.absentees;
          const done = data.sections.filter((s) => s.submittedAt).length;
          const forgotten = data.sections.filter((s) => s.missed?.length);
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
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: absent && 'repeat(2, minmax(0, 1fr))' },
              }}
            >
              <Stack sx={{ gap: 2.5 }}>
                {noSchool ? <YearPhase /> : <HolidayNote holiday={data.holiday} />}
                <Section
                  title={
                    noSchool
                      ? t('attendance.byClass')
                      : done === data.sections.length
                        ? t('attendance.allTaken')
                        : t('attendance.classesTaken', { done, total: data.sections.length })
                  }
                >
                  <ClassLines sections={data.sections} dayOff={noSchool || isDayOff(data.holiday)} />
                </Section>
                {forgotten.length > 0 && (
                  <Section title={t('attendance.forgottenTitle')}>
                    <Rows>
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
              {absent && done > 0 && (
                <Section title={t('dashboard.absentees', { count: absent.length })} note={absent.length ? t('attendance.absenteesText') : undefined}>
                  {absent.length ? (
                    <Rows>
                      {absent.map((a) => (
                        <PersonRow
                          key={a.id}
                          photo={a.thumbUrl}
                          name={a.name}
                          to={`/students/${a.id}`}
                          detail={[a.sectionName, a.guardianName].filter(Boolean).join(', ')}
                          actions={
                            <ContactButtons
                              phone={a.guardianPhone}
                              language={a.guardianLanguage}
                              message="contact.absentMessage"
                              params={{ name: a.name, school: school?.name, date: fmtDate(data.date) }}
                            />
                          }
                        />
                      ))}
                    </Rows>
                  ) : (
                    <Typography sx={{ color: 'success.main', fontWeight: 600 }}>{t('attendance.nobodyAbsent')}</Typography>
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
