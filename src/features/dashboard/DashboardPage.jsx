import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, Box, Button, ButtonBase, Card, CardContent, Chip, Grid, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { useGet } from '../../api/hooks';
import { EmptyState, IconTile, ListSkeleton, PageHeader, PersonRow, ProgressBar, Query, SectionTitle, Stat, percentTone } from '../../shared/components/ui';
import { useIcons } from '../../theme/LookContext';
import { fmtDate, isDayOff, todayISO } from '../../shared/utils/format';
import { can } from '../../shared/utils/permissions';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import ContactButtons from '../../shared/components/ContactButtons';

// First-time setup: what is needed, where it is done, and who may do it.
const SETUP = [
  ['year', '/years', 'years.manage'],
  ['grades', '/classes?tab=grades', 'structure.manage'],
  ['sections', '/classes', 'structure.manage'],
  ['subjects', '/classes', 'structure.manage'],
  ['teachers', '/staff', 'users.manage'],
  ['students', '/students', 'students.import'],
];
const SHOWN = 5;
const WARN_DAYS = 45;

const Tiles = ({ children }) => (
  <Box
    sx={{
      display: 'grid',
      gap: { xs: 1.5, sm: 2 },
      gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' },
      // Three tiles on a phone: the last one takes the whole second row.
      '& > :last-child': { gridColumn: { xs: '1 / -1', sm: 'auto' } },
    }}
  >
    {children}
  </Box>
);

// A number that opens the screen behind it (when this person may open that screen).
function Tile({ to, ...stat }) {
  if (!to) return <Stat {...stat} />;
  return (
    <ButtonBase component={RouterLink} to={to} sx={{ display: 'grid', justifyContent: 'stretch', alignItems: 'stretch', textAlign: 'start', borderRadius: 2 }}>
      <Stat {...stat} />
    </ButtonBase>
  );
}

function Trend({ rows }) {
  const { t } = useTranslation();
  const box = useRef(null);
  // On a phone the days do not all fit: begin at the newest one.
  useEffect(() => {
    if (box.current) box.current.scrollLeft = box.current.scrollWidth;
  }, [rows]);
  if (!rows.length) return <Typography sx={{ color: 'text.secondary' }}>{t('dashboard.noTrend')}</Typography>;
  const days = rows.map((r) => ({ ...r, pct: r.marked ? Math.round((100 * r.present) / r.marked) : 0 }));
  return (
    <Stack
      ref={box}
      direction="row"
      sx={{ gap: 0.5, alignItems: 'flex-end', height: 150, overflowX: 'auto' }}
      role="img"
      aria-label={`${t('dashboard.trend')}: ${days.map((r) => `${fmtDate(r.date)} ${r.pct}%`).join(', ')}`}
      tabIndex={0}
    >
      {days.map((r) => (
        <Stack key={r.date} sx={{ alignItems: 'center', minWidth: 28, flex: 1 }} title={`${fmtDate(r.date)}: ${r.pct}%`}>
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            {r.pct}
          </Typography>
          <Box sx={{ width: '70%', maxWidth: 36, height: `${r.pct}px`, bgcolor: `${percentTone(r.pct)}.main`, borderRadius: '6px 6px 2px 2px' }} />
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: r.date === todayISO() ? 700 : 400 }}>
            {dayjs(r.date).format('DD')}
          </Typography>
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
    <Box sx={{ mt: 1 }}>
      {(all ? rows : rows.slice(0, SHOWN)).map(render)}
      {rows.length > SHOWN && (
        <Button size="small" onClick={() => setAll((a) => !a)} aria-expanded={all}>
          {all ? t('dashboard.showFewer') : t('dashboard.showAll', { count: rows.length })}
        </Button>
      )}
    </Box>
  );
}

function Today({ today }) {
  const { t } = useTranslation();
  const I = useIcons();
  if (isDayOff(today.holiday))
    return (
      <Alert severity="info" icon={<I.holidays />}>
        <Typography sx={{ fontWeight: 700 }}>
          {today.holiday.type === 'weekly_off' ? t('today.weeklyOff') : t('today.holiday', { name: today.holiday.name })}
        </Typography>
        {t('dashboard.closedToday')}
      </Alert>
    );
  const done = today.sections.filter((s) => s.submittedAt);
  const waiting = today.sections.filter((s) => !s.submittedAt);
  const present = done.reduce((n, s) => n + (s.present || 0), 0);
  const soFar = done.length > 0 && waiting.length > 0 ? t('dashboard.soFar') : undefined;
  return (
    <Stack sx={{ gap: 2 }}>
      {today.holiday && <Alert severity="info">{t('today.eventDay', { name: today.holiday.name })}</Alert>}
      <Tiles>
        <Tile
          to="/attendance"
          icon="attendance"
          label={t('dashboard.classesDone')}
          value={`${done.length}/${today.sections.length}`}
          tone={waiting.length ? 'warning' : 'success'}
        />
        <Tile
          to="/attendance"
          icon="absent"
          label={t('dashboard.absentToday')}
          value={done.length ? today.absentees.length : null}
          tone={done.length ? 'error' : undefined}
          hint={soFar}
        />
        <Tile icon="meals" label={t('dashboard.mealsToday')} value={done.length ? present : null} hint={soFar} />
      </Tiles>
      {waiting.length > 0 ? (
        <Card sx={{ p: 2 }}>
          <Typography variant="h3">{t('dashboard.pendingClasses')}</Typography>
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mt: 1 }}>
            {waiting.map((s) => (
              <Chip
                key={s.id}
                clickable
                color="warning"
                variant="outlined"
                icon={<I.attendance />}
                label={s.name}
                component={RouterLink}
                to={`/attendance/${s.id}`}
                sx={{ minHeight: 44 }}
              />
            ))}
          </Stack>
        </Card>
      ) : (
        <Alert severity="success">{t('dashboard.allDone')}</Alert>
      )}
    </Stack>
  );
}

function Setup({ setup, role }) {
  const { t } = useTranslation();
  const I = useIcons();
  // The steps build on each other, so the first open one is the one to do now.
  const next = SETUP.find(([k]) => !setup[k])?.[0];
  return (
    <Card>
      <CardContent>
        <Typography variant="h2" gutterBottom>
          {t('dashboard.setupTitle')}
        </Typography>
        {SETUP.map(([k, to, perm]) => (
          <Stack key={k} direction="row" sx={{ gap: 1, alignItems: 'center', minHeight: 48 }}>
            {setup[k] ? <I.done color="success" /> : <I.todo color="disabled" />}
            <Typography sx={{ flex: 1, fontWeight: k === next ? 700 : 400 }}>{t(`dashboard.setup.${k}`)}</Typography>
            {!setup[k] && can(role, perm) && (
              <Button size="small" variant={k === next ? 'contained' : 'text'} component={RouterLink} to={to}>
                {t('dashboard.doThis')}
              </Button>
            )}
          </Stack>
        ))}
      </CardContent>
    </Card>
  );
}

// Something to act on: the button sits under the text, so both stay readable on a phone.
function Notice({ severity, icon, to, button, children }) {
  return (
    <Alert severity={severity} icon={icon}>
      {children}
      <Box sx={{ mt: 1 }}>
        <Button variant="outlined" color="inherit" size="small" component={RouterLink} to={to}>
          {button}
        </Button>
      </Box>
    </Alert>
  );
}

function YearEnds({ year }) {
  const { t } = useTranslation();
  const days = dayjs(year.endDate).diff(dayjs(todayISO()), 'day');
  if (days > WARN_DAYS) return null;
  return (
    <Notice severity={days < 0 ? 'warning' : 'info'} to="/years" button={t('nav.years')}>
      {days < 0 ? t('dashboard.yearEnded', { name: year.name, date: fmtDate(year.endDate) }) : t('dashboard.yearEnds', { name: year.name, count: days })}
    </Notice>
  );
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const q = useGet('/dashboard');
  const { school, role } = useAuth();
  const { isPast } = useYear();
  const I = useIcons();
  const link = (perm, to) => (can(role, perm) ? to : undefined);
  return (
    <>
      <PageHeader title={t('nav.dashboard')} icon="dashboard" subtitle={q.data?.data.today && !isPast ? fmtDate(q.data.data.today.date) : undefined} />
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) => {
          const { today, counts, year } = data;
          const settingUp = SETUP.some(([k]) => !data.setup[k]);
          const taught = data.syllabus.filter((s) => s.total > 0);
          return (
            <Stack sx={{ gap: 3 }}>
              {settingUp && !isPast && <Setup setup={data.setup} role={role} />}
              {today?.sections.length > 0 && !isPast && (
                <Box component="section">
                  <SectionTitle icon="today">{t('dashboard.today')}</SectionTitle>
                  <Today today={today} />
                </Box>
              )}
              {!isPast && counts.healthFollowUps > 0 && (
                <Notice severity="warning" icon={<I.health />} to="/follow-ups" button={t('dashboard.seeList')}>
                  {t('health.followUpsAlert', { count: counts.healthFollowUps })}
                </Notice>
              )}
              {year?.status === 'active' && can(role, 'years.manage') && <YearEnds year={year} />}
              {data.consecutiveAbsences?.length > 0 && !isPast && (
                <Card component="section" sx={{ borderLeft: 6, borderLeftColor: 'error.main', borderLeftStyle: 'solid' }}>
                  <CardContent>
                    <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center' }}>
                      <IconTile name="absent" tone="error" />
                      <Box>
                        <Typography variant="h3" component="h2">
                          {t('dashboard.streakTitle')}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          {t('dashboard.streakHelp')}
                        </Typography>
                      </Box>
                    </Stack>
                    <Children
                      rows={data.consecutiveAbsences}
                      render={(s) => (
                        <PersonRow
                          key={s.id}
                          photo={s.thumbUrl}
                          name={s.name}
                          to={`/students/${s.id}`}
                          badge={<Chip size="small" color="error" label={t('dashboard.daysChip', { count: s.days })} />}
                          detail={`${s.sectionName} · ${t('dashboard.since', { date: fmtDate(s.since) })}`}
                          actions={
                            <ContactButtons
                              phone={s.guardianPhone}
                              language={s.guardianLanguage}
                              message="contact.streakMessage"
                              params={{ name: s.name, school: school?.name, days: s.days }}
                            />
                          }
                        />
                      )}
                    />
                  </CardContent>
                </Card>
              )}
              <Box component="section">
                <SectionTitle icon="school">{t('dashboard.school')}</SectionTitle>
                <Tiles>
                  <Tile to="/students" icon="students" label={t('dashboard.students')} value={counts.students} />
                  <Tile to={link('users.manage', '/staff')} icon="teacher" tone="secondary" label={t('dashboard.teachers')} value={counts.teachers} />
                  <Tile to={link('structure.manage', '/classes')} icon="classes" tone="info" label={t('dashboard.sections')} value={counts.sections} />
                </Tiles>
              </Box>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Card component="section" sx={{ height: '100%' }}>
                    <CardContent>
                      <Typography variant="h3" component="h2" gutterBottom>
                        {t('dashboard.trend')}
                      </Typography>
                      <Trend rows={data.trend} />
                    </CardContent>
                  </Card>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Card component="section" sx={{ height: '100%' }}>
                    <CardContent>
                      <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                        <Typography variant="h3" component="h2" sx={{ flex: 1 }}>
                          {t('dashboard.syllabusProgress')}
                        </Typography>
                        <Button size="small" component={RouterLink} to="/syllabus">
                          {t('common.viewAll')}
                        </Button>
                      </Stack>
                      {taught.map((s) => (
                        <Box key={s.sectionId} sx={{ mt: 1.5 }}>
                          <Stack direction="row" sx={{ mb: 0.5 }}>
                            <Typography
                              component={RouterLink}
                              to={`/syllabus?sectionId=${s.sectionId}`}
                              sx={{ flex: 1, fontWeight: 600, color: 'text.primary', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                            >
                              {s.sectionName}
                            </Typography>
                            <Typography sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>{s.percent}%</Typography>
                          </Stack>
                          <ProgressBar percent={s.percent} label={`${s.sectionName}: ${s.percent}%`} />
                        </Box>
                      ))}
                      {!taught.length && <EmptyState icon="syllabus" title={t('dashboard.noSyllabus')} />}
                    </CardContent>
                  </Card>
                </Grid>
                {!isPast && data.trend.length > 0 && (
                  <Grid size={{ xs: 12 }}>
                    <Card component="section">
                      <CardContent>
                        <Typography variant="h3" component="h2">
                          {t('dashboard.atRisk')}
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          {t('dashboard.atRiskHelp')}
                        </Typography>
                        <Children
                          rows={data.atRisk}
                          render={(s) => (
                            <PersonRow
                              key={s.id}
                              photo={s.thumbUrl}
                              name={s.name}
                              to={`/students/${s.id}`}
                              detail={s.sectionName}
                              badge={<Chip size="small" color={percentTone(s.percent)} label={`${s.percent}%`} />}
                              actions={
                                <ContactButtons
                                  phone={s.guardianPhone}
                                  language={s.guardianLanguage}
                                  message="contact.lowAttendanceMessage"
                                  params={{ name: s.name, school: school?.name, percent: s.percent }}
                                />
                              }
                            />
                          )}
                        />
                        {!data.atRisk.length && <Typography sx={{ color: 'success.main' }}>{t('dashboard.noneAtRisk')}</Typography>}
                      </CardContent>
                    </Card>
                  </Grid>
                )}
                {!isPast && data.birthdays.length > 0 && (
                  <Grid size={{ xs: 12 }}>
                    <Alert severity="success" icon={<I.birthday />}>
                      {t('dashboard.birthdays', { names: data.birthdays.map((b) => `${b.name} (${b.sectionName})`).join(', ') })}
                    </Alert>
                  </Grid>
                )}
              </Grid>
            </Stack>
          );
        }}
      </Query>
    </>
  );
}
