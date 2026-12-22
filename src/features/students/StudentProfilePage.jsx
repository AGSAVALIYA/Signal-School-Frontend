import { useState } from 'react';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router';
import { Alert, Box, Button, Card, CardContent, Chip, Grid, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { can } from '../../shared/utils/permissions';
import { EmptyState, PageHeader, Query } from '../../shared/components/ui';
import PhotoPicker from '../../shared/components/PhotoPicker';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { LANGUAGES } from '../../i18n';
import { fmtDate, localName, todayISO } from '../../shared/utils/format';
import StudentForm from './StudentForm';
import LeaveDialog from './LeaveDialog';
import DiaryList from '../diary/DiaryList';
import HealthTab from '../health/HealthTab';
import HistoryTab from './HistoryTab';
import ReadmitDialog from './ReadmitDialog';
import useMyClasses from './useMyClasses';
import { TERMS } from '../marks/marks';
import ContactButtons from '../../shared/components/ContactButtons';
import { useIcons } from '../../theme/LookContext';

function Info({ label, value, half }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <Grid size={{ xs: half ? 6 : 12, sm: 6, md: 4 }}>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography sx={{ overflowWrap: 'anywhere' }}>{value}</Typography>
    </Grid>
  );
}

function Details({ s }) {
  const { t, i18n } = useTranslation();
  const f = (k) => t(`students.fields.${k}`);
  const ageText = s.age !== null ? `${t('students.ageYears', { count: s.age })}${s.dobIsApproximate ? ` (${t('students.approx')})` : ''}` : null;
  return (
    <Stack sx={{ gap: 2 }}>
      <Card>
        <CardContent>
          <Typography variant="h3" gutterBottom>
            {t('students.sections.child')}
          </Typography>
          <Grid container spacing={2}>
            <Info half label={f('grNumber')} value={s.grNumber} />
            <Info half label={f('class')} value={s.enrollment?.sectionName} />
            <Info half label={f('rollNumber')} value={s.enrollment?.rollNumber} />
            <Info half label={f('gender')} value={s.gender && t(`students.gender.${s.gender}`)} />
            <Info half label={f('dob')} value={fmtDate(s.dob)} />
            <Info half label={t('students.age')} value={ageText} />
            <Info half label={f('admissionDate')} value={fmtDate(s.admissionDate)} />
            <Info half label={f('bloodGroup')} value={s.bloodGroup} />
            <Info half label={f('aadhaarLast4')} value={s.aadhaarLast4 && `XXXX-XXXX-${s.aadhaarLast4}`} />
          </Grid>
          {s.activities?.length > 0 && (
            <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mt: 2 }}>
              {s.activities.map((a) => (
                <Chip key={a.id} label={localName(a, i18n.language)} />
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Typography variant="h3" gutterBottom>
            {t('students.sections.family')}
          </Typography>
          <Grid container spacing={2}>
            <Info label={f('guardianName')} value={s.guardianName} />
            <Info label={f('guardianRelation')} value={s.guardianRelation} />
            <Info label={f('guardianPhone')} value={s.guardianPhone && <a href={`tel:${s.guardianPhone}`}>{s.guardianPhone}</a>} />
            <Info label={f('guardianPhone2')} value={s.guardianPhone2 && <a href={`tel:${s.guardianPhone2}`}>{s.guardianPhone2}</a>} />
            <Info label={f('guardianLanguage')} value={LANGUAGES.find((l) => l.code === s.guardianLanguage)?.native} />
            <Info label={f('fatherName')} value={s.fatherName} />
            <Info label={f('motherName')} value={s.motherName} />
            <Info label={f('address')} value={s.address} />
            <Info label={f('consentPhoto')} value={s.consentPhoto ? t('common.yes') : t('common.no')} />
          </Grid>
        </CardContent>
      </Card>
    </Stack>
  );
}

function ReportCardLink({ id }) {
  const { t } = useTranslation();
  const [term, setTerm] = useState('S1');
  return (
    <Stack direction="row" sx={{ gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
      <TextField select label={t('marks.term')} value={term} onChange={(e) => setTerm(e.target.value)} sx={{ maxWidth: 200 }}>
        {TERMS.map((x) => (
          <MenuItem key={x} value={x}>
            {t(`marks.terms.${x}`)}
          </MenuItem>
        ))}
      </TextField>
      <Button variant="contained" component={RouterLink} to={`/report-card/${id}?term=${term}`}>
        {t('marks.openReportCard')}
      </Button>
    </Stack>
  );
}

const TABS = ['details', 'diary', 'history', 'reportCard', 'health'];

export default function StudentProfilePage() {
  const { t } = useTranslation();
  const I = useIcons();
  const { id } = useParams();
  const { role } = useAuth();
  const { readOnly, selected, setYear } = useYear();
  const { mine } = useMyClasses();
  const notify = useNotify();
  const run = useAction();
  // The open tab is part of the address: back, reload and shared links come back to it.
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'details';
  const setTab = (v) => setParams(v === 'details' ? {} : { tab: v }, { replace: true, preventScrollReset: true });
  const [open, setOpen] = useState(null); // 'edit' | 'leave' | 'readmit'
  const close = () => setOpen(null);
  const q = useGet(`/students/${id}`);
  // Every screen that shows this child, their class or how many children there are.
  const inv = { invalidate: ['/students', '/today', '/attendance', '/dashboard', '/sections', '/marks', '/report-cards', '/health', '/diary'] };
  const update = useSend((body) => api.patch(`/students/${id}`, body), inv);
  const photo = useSend((file) => {
    const fd = new FormData();
    fd.append('photo', file);
    return api.post(`/students/${id}/photo`, fd);
  }, inv);
  const leave = useSend((body) => api.post(`/students/${id}/leave`, body), inv);
  const readmit = useSend((classSectionId) => api.post(`/students/${id}/readmit`, { classSectionId }), inv);

  return (
    <>
      {!q.data && <PageHeader back title={t('nav.students')} />}
      <Query q={q}>
        {({ data: s }) => {
          // The new-year wizard notes already in spring who will leave or finish; until that day they are in class.
          const soon = s.status !== 'active' && s.leftOn > todayISO();
          const active = s.status === 'active' || soon;
          const inClass = Boolean(s.enrollment);
          // A child without a class this year is the office's to change.
          const own = inClass ? mine(s.enrollment.classSectionId) : role !== 'teacher';
          const canWrite = can(role, 'students.write') && !readOnly && own;
          const canLeave = can(role, 'students.leave');
          return (
            <>
              <PageHeader back title={s.name} />
              {!active && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  <Typography>
                    {[
                      t(`students.statuses.${s.status}`),
                      s.leftOn && fmtDate(s.leftOn),
                      s.leftReason && t(`students.reasons.${s.leftReason}`),
                      s.leftToSchool,
                      s.leftNote,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Typography>
                  {canLeave && !readOnly && (
                    <Button variant="contained" sx={{ mt: 1.5 }} onClick={() => setOpen('readmit')}>
                      {t('students.readmit')}
                    </Button>
                  )}
                </Alert>
              )}
              {soon && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  {t('students.studiesUntil', { date: fmtDate(s.leftOn), status: t(`students.statuses.${s.status}`) })}
                </Alert>
              )}
              {active && !inClass && selected && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  {t('students.noClassThisYear', { year: selected.name })}
                </Alert>
              )}
              <Card sx={{ p: { xs: 2, sm: 2.5 }, mb: 2 }}>
                <Stack direction="row" sx={{ gap: { xs: 2, sm: 3 }, alignItems: 'center', flexWrap: 'wrap' }}>
                  <PhotoPicker url={s.photoUrl} name={s.name} disabled={!canWrite} onUpload={(file) => run(() => photo.mutateAsync(file), t('common.saved'))} />
                  <Box sx={{ flex: '1 1 180px', minWidth: 0 }}>
                    <Stack direction="row" sx={{ gap: 0.75, flexWrap: 'wrap' }}>
                      {inClass && <Chip color="primary" icon={<I.classes />} label={s.enrollment.sectionName} />}
                      {s.enrollment?.rollNumber && <Chip variant="outlined" label={`${t('students.fields.rollNumber')} ${s.enrollment.rollNumber}`} />}
                      <Chip variant="outlined" label={`GR ${s.grNumber}`} />
                      {s.age !== null && s.age !== undefined && <Chip variant="outlined" label={t('students.ageYears', { count: s.age })} />}
                    </Stack>
                  </Box>
                  {s.guardianPhone && (
                    <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flex: '1 1 260px', minWidth: 0 }}>
                      <Typography sx={{ color: 'text.secondary', minWidth: 0, overflowWrap: 'anywhere' }}>
                        {[s.guardianName, s.guardianRelation].filter(Boolean).join(' · ') || t('students.fields.guardianPhone')}
                      </Typography>
                      <ContactButtons phone={s.guardianPhone} language={s.guardianLanguage} />
                    </Stack>
                  )}
                  <Stack
                    direction="row"
                    sx={{ gap: 1, flexWrap: 'wrap', width: { xs: '100%', md: 'auto' }, '& > *': { flex: { xs: '1 1 auto', md: '0 0 auto' } } }}
                  >
                    {canWrite && (
                      <Button startIcon={<I.edit />} variant="outlined" onClick={() => setOpen('edit')}>
                        {t('common.edit')}
                      </Button>
                    )}
                    {canLeave && !active && (
                      <Button component={RouterLink} to={`/students/${s.id}/certificate`} startIcon={<I.certificate />} variant="outlined">
                        {t('certificate.open')}
                      </Button>
                    )}
                    {canLeave && active && !readOnly && (
                      <Button color="warning" onClick={() => setOpen('leave')}>
                        {t('students.markLeft')}
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </Card>
              {/* All five are always in sight: sideways-scrolling tabs hid the last ones on a phone. */}
              <Tabs
                value={tab}
                onChange={(_, v) => setTab(v)}
                sx={{
                  mb: 2,
                  '& .MuiTabs-list': { flexWrap: 'wrap', gap: 1 },
                  '& .MuiTabs-indicator': { display: 'none' },
                  '& .MuiTab-root': {
                    minHeight: 44,
                    minWidth: 0,
                    px: { xs: 1.5, sm: 2.5 },
                    py: 0.5,
                    fontSize: { xs: '0.9rem', sm: '1rem' },
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 99,
                    bgcolor: 'background.paper',
                  },
                  '& .MuiTab-root.Mui-selected': { bgcolor: 'primary.main', borderColor: 'primary.main', color: 'primary.contrastText' },
                }}
              >
                {TABS.map((x) => (
                  <Tab key={x} value={x} label={t(`students.tabs.${x}`)} />
                ))}
              </Tabs>
              {tab === 'details' && <Details s={s} />}
              {tab === 'diary' && <DiaryList studentId={s.id} canWrite={can(role, 'diary.write') && !readOnly && active && inClass && own} />}
              {tab === 'history' && (
                <HistoryTab
                  id={s.id}
                  onOpenYear={(yearId) => {
                    setYear(yearId);
                    setTab('details');
                    window.scrollTo({ top: 0 });
                  }}
                />
              )}
              {tab === 'reportCard' &&
                (inClass ? <ReportCardLink id={s.id} /> : <EmptyState icon="marks" title={t('students.noClassThisYear', { year: selected?.name })} />)}
              {tab === 'health' && <HealthTab studentId={s.id} canWrite={can(role, 'health.write') && active && !readOnly && own} />}

              {open === 'edit' && <StudentForm student={s} onClose={close} onSubmit={(body) => update.mutateAsync(body)} />}
              {open === 'leave' && <LeaveDialog name={s.name} onClose={close} onSubmit={(body) => run(() => leave.mutateAsync(body), t('common.saved'))} />}
              {open === 'readmit' && (
                <ReadmitDialog
                  name={s.name}
                  sectionId={s.enrollment?.classSectionId}
                  onClose={close}
                  onSubmit={async (section) => {
                    const ok = await run(() => readmit.mutateAsync(section.id));
                    if (ok) notify.success(t('students.readmitted', { name: s.name, class: section.name }));
                    return ok;
                  }}
                />
              )}
            </>
          );
        }}
      </Query>
    </>
  );
}
