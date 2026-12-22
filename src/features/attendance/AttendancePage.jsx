import { Link as RouterLink } from 'react-router';
import { Box, Button, Card, CardActionArea, Grid, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { isStaff } from '../../shared/utils/permissions';
import { EmptyState, PageHeader, PersonRow, Query, SectionTitle, Stat, StatGrid, percentTone } from '../../shared/components/ui';
import { useIcons } from '../../theme/LookContext';
import { fmtDate } from '../../shared/utils/format';
import { HolidayNote, SectionCard } from '../today/TodayPage';
import ContactButtons from '../../shared/components/ContactButtons';

// Staff see the whole school's status today; teachers see their own classes.
export default function AttendancePage() {
  const { t } = useTranslation();
  const { role, school } = useAuth();
  const I = useIcons();
  const staff = isStaff(role) || role === 'clerk';
  const q = useGet(staff ? '/attendance/today' : '/today');
  const register = (
    <Button startIcon={<I.register />} component={RouterLink} to="/attendance/register" sx={{ alignSelf: 'flex-start' }}>
      {t('attendance.registerTitle')}
    </Button>
  );
  return (
    <>
      {/* A teacher comes here to take attendance: the register waits under the classes. */}
      <PageHeader title={t('nav.attendance')} subtitle={q.data ? fmtDate(q.data.data.date) : undefined} actions={staff && register} />
      <Query q={q}>
        {({ data }) => {
          if (!staff)
            return data.sections.length ? (
              <Stack sx={{ gap: 2 }}>
                <HolidayNote holiday={data.holiday} />
                <Grid container spacing={2}>
                  {data.sections.map((s) => (
                    <Grid size={{ xs: 12, sm: 6, md: 4 }} key={s.id}>
                      <SectionCard s={s} />
                    </Grid>
                  ))}
                </Grid>
                {register}
              </Stack>
            ) : (
              <EmptyState icon="classes" title={t('today.noClasses')} text={t('today.noClassesText')} />
            );
          const done = data.sections.filter((s) => s.submittedAt);
          const present = done.reduce((n, s) => n + (s.present || 0), 0);
          const marked = done.reduce((n, s) => n + (s.present || 0) + (s.absent || 0) + (s.leave || 0), 0);
          const rate = marked ? Math.round((100 * present) / marked) : 0;
          return (
            <Stack sx={{ gap: 3 }}>
              <HolidayNote holiday={data.holiday} />
              <StatGrid>
                <Stat
                  label={t('dashboard.classesDone')}
                  value={`${done.length}/${data.sections.length}`}
                  tone={done.length === data.sections.length ? 'success' : 'warning'}
                />
                <Stat label={t('dashboard.attendanceRate')} value={marked ? `${rate}%` : '–'} tone={marked ? percentTone(rate) : undefined} />
                <Stat label={t('dashboard.absentToday')} value={data.absentees.length} tone={data.absentees.length ? 'error' : undefined} />
                <Stat label={t('dashboard.mealsToday')} value={done.length ? present : '–'} />
              </StatGrid>
              <Box>
                <SectionTitle>{t('attendance.byClass')}</SectionTitle>
                <Grid container spacing={1.5}>
                  {data.sections.map((s) => {
                    const ok = Boolean(s.submittedAt);
                    return (
                      <Grid key={s.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                        <Card>
                          <CardActionArea
                            component={RouterLink}
                            to={`/attendance/${s.id}`}
                            sx={{ p: 1.5, display: 'flex', gap: 1.5, alignItems: 'center', justifyContent: 'flex-start' }}
                          >
                            {ok ? <I.done color="success" /> : <I.todo color="warning" />}
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography sx={{ fontWeight: 700 }}>{s.name}</Typography>
                              <Typography variant="body2" sx={{ color: ok ? 'success.main' : 'warning.main', fontWeight: 600 }}>
                                {ok ? t('attendance.classSummary', { present: s.present ?? 0, absent: s.absent ?? 0 }) : t('common.pending')}
                              </Typography>
                            </Box>
                            <I.chevron sx={{ color: 'text.secondary' }} />
                          </CardActionArea>
                        </Card>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
              {data.absentees.length > 0 && (
                <Box>
                  <SectionTitle>{t('dashboard.absentees')}</SectionTitle>
                  <Card sx={{ px: 2 }}>
                    {data.absentees.map((a) => (
                      <PersonRow
                        key={a.id}
                        photo={a.thumbUrl}
                        name={a.name}
                        to={`/students/${a.id}`}
                        detail={[a.sectionName, a.guardianPhone && `${a.guardianName ? `${a.guardianName}: ` : ''}${a.guardianPhone}`]
                          .filter(Boolean)
                          .join(' · ')}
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
                  </Card>
                </Box>
              )}
            </Stack>
          );
        }}
      </Query>
    </>
  );
}
