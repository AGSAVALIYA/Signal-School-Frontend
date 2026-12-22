import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, Box, Button, Card, Chip, Grid, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { EmptyState, PageHeader, Query, SectionTitle } from '../../shared/components/ui';
import InstallCard from '../../shared/components/InstallCard';
import SubjectRows from '../../shared/components/SubjectRows';
import { fmtDate, fmtTime, isDayOff } from '../../shared/utils/format';
import { useIcons } from '../../theme/LookContext';
import ClassNoteDialog from '../diary/ClassNoteDialog';

// One class: what is open today, one big button for it, and two quiet ones.
export function SectionCard({ s, onNote }) {
  const { t } = useTranslation();
  const I = useIcons();
  const done = Boolean(s.submittedAt);
  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', p: 2, gap: 1.5 }}>
      <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h2" component="h3">
            {s.name}
          </Typography>
          <Typography sx={{ color: done ? 'success.main' : 'warning.main', fontWeight: 600 }}>
            {done ? t('today.attendanceDone', { present: s.present, total: s.strength, time: fmtTime(s.submittedAt) }) : t('today.attendanceNotTaken')}
          </Typography>
        </Box>
        {s.isClassTeacher && <Chip size="small" icon={<I.star />} label={t('today.classTeacher')} sx={{ display: { xs: 'none', sm: 'inline-flex' } }} />}
      </Stack>
      <Button
        variant={done ? 'outlined' : 'contained'}
        size="large"
        startIcon={done ? <I.edit /> : <I.attendance />}
        component={RouterLink}
        to={`/attendance/${s.id}`}
        fullWidth
        sx={done ? undefined : { minHeight: 56, fontSize: '1.1rem' }}
      >
        {done ? t('today.editAttendance') : t('today.takeAttendance')}
      </Button>
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mt: 'auto' }}>
        <Button startIcon={<I.students />} component={RouterLink} to={`/students?sectionId=${s.id}`} sx={{ flex: 1, px: 1, whiteSpace: 'nowrap' }}>
          {t('today.students')}
        </Button>
        {onNote && (
          <Button startIcon={<I.note />} onClick={() => onNote(s)} sx={{ flex: 1, px: 1, whiteSpace: 'nowrap' }}>
            {t('today.classNote')}
          </Button>
        )}
      </Stack>
    </Card>
  );
}

// What the school calendar says about today.
export function HolidayNote({ holiday }) {
  const { t } = useTranslation();
  if (!holiday) return null;
  const text = holiday.type === 'weekly_off' ? t('today.weeklyOff') : t(isDayOff(holiday) ? 'today.holiday' : 'today.eventDay', { name: holiday.name });
  return <Alert severity="info">{text}</Alert>;
}

// The teacher's home: what to do today, then the syllabus they teach.
export default function TodayPage() {
  const { t } = useTranslation();
  const { me } = useAuth();
  const q = useGet('/today');
  const [note, setNote] = useState(null);
  return (
    <Query q={q}>
      {({ data }) => {
        const pending = data.sections.filter((s) => !s.submittedAt).length;
        return (
          <Stack sx={{ gap: 3 }}>
            {/* The header brings its own space below: together with the gap of this column it would be too much. */}
            <Box sx={{ mb: { xs: -2.5, sm: -3 } }}>
              <PageHeader
                title={t('today.greeting', { name: me.name.split(' ')[0] })}
                tabTitle={t('nav.today')}
                subtitle={fmtDate(data.date)}
                help={t('help.today')}
              />
            </Box>
            {data.year && data.sections.length > 1 && !isDayOff(data.holiday) && (
              <Typography sx={{ mt: -1.5, fontWeight: 600, color: pending ? 'warning.main' : 'success.main' }}>
                {pending ? t('today.pendingSummary', { count: pending }) : t('today.allDoneSummary')}
              </Typography>
            )}
            <HolidayNote holiday={data.holiday} />
            {!data.year ? (
              <EmptyState icon="years" title={t('today.noYear')} />
            ) : (
              <>
                <Box>
                  <SectionTitle>{t('today.myClasses')}</SectionTitle>
                  {data.sections.length ? (
                    <Grid container spacing={2}>
                      {data.sections.map((s) => (
                        <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={s.id}>
                          <SectionCard s={s} onNote={setNote} />
                        </Grid>
                      ))}
                    </Grid>
                  ) : (
                    <EmptyState icon="classes" title={t('today.noClasses')} text={t('today.noClassesText')} />
                  )}
                </Box>
                <InstallCard dismissible />
                {data.subjects.length > 0 && (
                  <Box>
                    <SectionTitle>{t('today.mySubjects')}</SectionTitle>
                    <SubjectRows subjects={data.subjects.map((s) => ({ ...s, name: `${s.name} · ${s.sectionName}` }))} />
                  </Box>
                )}
              </>
            )}
            {note && <ClassNoteDialog section={note} onClose={() => setNote(null)} />}
          </Stack>
        );
      }}
    </Query>
  );
}
