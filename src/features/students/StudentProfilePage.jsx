import { useState } from 'react';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router';
import { Alert, Box, Button, IconButton, Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api, inYear } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { can } from '../../shared/utils/permissions';
import { PageHeader, Query } from '../../shared/components/ui';
import { Fact, Facts, Row, Rows, Section } from '../../shared/components/pieces';
import Segments from '../../shared/components/Segments';
import PhotoPicker from '../../shared/components/PhotoPicker';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { fmtDate, localName, todayISO } from '../../shared/utils/format';
import AadhaarFact from './AadhaarFact';
import StudentForm from './StudentForm';
import LeaveDialog from './LeaveDialog';
import DiaryList from '../diary/DiaryList';
import HealthTab from '../health/HealthTab';
import HistoryTab from './HistoryTab';
import MonthAttendance from './MonthAttendance';
import ReadmitDialog from './ReadmitDialog';
import useMyClasses from './useMyClasses';
import { useSections } from '../../shared/components/SectionSelect';
import YearResults from './YearResults';
import { lastTerm } from '../marks/marks';
import { I } from '../../theme/icons';

// Side by side on a computer, one below the other on a phone.
const Columns = ({ left = '1fr', children }) => (
  <Box
    sx={{
      display: 'grid',
      columnGap: 3,
      rowGap: 3,
      alignItems: 'start',
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: `minmax(0, ${left}) minmax(0, 1fr)` },
    }}
  >
    {children}
  </Box>
);

// A number to call, big enough for a thumb.
const TapLink = styled('a')({ display: 'inline-block', padding: '10px 0', margin: '-10px 0', minWidth: 44 });

// How the child is doing: the month as a calendar, then the year's attendance, the results per subject and the report card.
function Studies({ s, history, year }) {
  const { t } = useTranslation();
  const { sections } = useSections();
  return (
    <Query q={history}>
      {({ data }) => {
        const now = data.find((h) => h.academicYearId === year?.id);
        // A class with the school's own card has something to print also before the first marks.
        const term = lastTerm(now?.reports) ?? (sections.find((x) => x.id === now?.sectionId)?.reportForm && 'YEAR');
        return (
          <Columns left="380px">
            <MonthAttendance key={data.map((h) => [h.academicYearId, h.enrolledOn, h.exitedOn].join('.')).join()} student={s} enrollments={data} />
            {now && (
              <Section title={t('students.yearTitle', { name: now.yearName })}>
                <YearResults card year={now} />
                {term && (
                  <Rows sx={{ mt: 2 }}>
                    <Row to={`/report-card/${s.id}?term=${term}`} icon="print" title={t('marks.openReportCard')} />
                  </Rows>
                )}
              </Section>
            )}
          </Columns>
        );
      }}
    </Query>
  );
}

// The child's line in the register. Nothing is said twice: name, class and roll number stand at the top of the page.
function Details({ s, own, children }) {
  const { t, i18n } = useTranslation();
  const f = (k) => t(`students.fields.${k}`);
  const age =
    s.age !== null && s.age !== undefined ? `${t('students.ageYears', { count: s.age })}${s.dobIsApproximate ? ` (${t('students.approx')})` : ''}` : null;
  const phone = (n) => n && <TapLink href={`tel:${n}`}>{n}</TapLink>;
  const relation = s.guardianRelation && t(`students.relations.${s.guardianRelation}`);
  return (
    <Columns>
      <Section title={t('students.sections.family')}>
        <Facts>
          <Fact label={relation || f('guardianName')}>{s.guardianName}</Fact>
          <Fact label={f('guardianPhone')}>{phone(s.guardianPhone)}</Fact>
          <Fact label={f('guardianPhone2')}>{phone(s.guardianPhone2)}</Fact>
          {s.fatherName !== s.guardianName && <Fact label={f('fatherName')}>{s.fatherName}</Fact>}
          {s.motherName !== s.guardianName && <Fact label={f('motherName')}>{s.motherName}</Fact>}
          <Fact label={f('address')}>{s.address}</Fact>
          <Fact label={f('consentPhoto')}>{s.consentPhoto ? t('common.yes') : t('common.no')}</Fact>
        </Facts>
      </Section>
      <Section title={t('students.sections.child')}>
        <Facts>
          <Fact label={f('grNumber')}>{s.grNumber}</Fact>
          <Fact label={f('dob')}>{[fmtDate(s.dob), age].filter(Boolean).join(', ')}</Fact>
          <Fact label={f('gender')}>{s.gender && t(`students.gender.${s.gender}`)}</Fact>
          <Fact label={f('admissionDate')}>{fmtDate(s.admissionDate)}</Fact>
          <Fact label={f('bloodGroup')}>{s.bloodGroup}</Fact>
          <Fact label={f('aadhaar')}>{s.aadhaarLast4 && <AadhaarFact key={s.aadhaarLast4} s={s} own={own} />}</Fact>
          <Fact label={t('classes.tabs.activities')}>{s.activities?.map((a) => localName(a, i18n.language)).join(', ')}</Fact>
        </Facts>
      </Section>
      {children}
    </Columns>
  );
}

// The tabs with their pictures; the first one opens by itself.
const TABS = { studies: 'marks', diary: 'note', health: 'health', details: 'details', history: 'history' };
const FIRST = 'studies';

export default function StudentProfilePage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { role, access } = useAuth();
  const { readOnly, selected, setYear } = useYear();
  const { mine } = useMyClasses();
  const notify = useNotify();
  const run = useAction();
  // The open tab is part of the address: back, reload and shared links come back to it.
  const [params, setParams] = useSearchParams();
  const tab = Object.hasOwn(TABS, params.get('tab')) ? params.get('tab') : FIRST;
  const setTab = (v) => setParams(v === FIRST ? {} : { tab: v }, { replace: true, preventScrollReset: true });
  const [open, setOpen] = useState(null); // 'edit' | 'leave' | 'readmit'
  const close = () => setOpen(null);
  const q = useGet(`/students/${id}`);
  const history = useGet(`/students/${id}/history`); // months of the calendar, results
  // Every screen that shows this child, their class or how many children there are.
  const inv = { invalidate: ['/students', '/today', '/attendance', '/dashboard', '/sections', '/marks', '/report-cards', '/health', '/diary'] };
  const update = useSend((body) => api.patch(`/students/${id}`, body), inv);
  const photo = useSend((file) => {
    const fd = new FormData();
    fd.append('photo', file);
    return api.post(`/students/${id}/photo`, fd);
  }, inv);
  const leave = useSend((body) => api.post(`/students/${id}/leave`, body), inv);
  const readmit = useSend(({ classSectionId, year }) => api.post(`/students/${id}/readmit`, { classSectionId }, inYear(year)), inv);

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
          const canWrite = can(access, 'students.write') && !readOnly && own;
          const canLeave = can(access, 'students.leave');
          // Admitted for the year that is being prepared.
          const later = !inClass && history.data?.data.find((h) => h.yearStatus === 'planned');
          return (
            <>
              <PageHeader
                back
                title={s.name}
                subtitle={
                  inClass &&
                  (s.enrollment.rollNumber
                    ? t('students.rollIn', { class: s.enrollment.sectionName, roll: s.enrollment.rollNumber })
                    : s.enrollment.sectionName)
                }
                lead={
                  <PhotoPicker
                    size={64}
                    url={s.photoUrl}
                    name={s.name}
                    disabled={!canWrite}
                    onUpload={(file) => run(() => photo.mutateAsync(file), t('common.saved'))}
                  />
                }
                aside={
                  canWrite && (
                    <IconButton color="primary" aria-label={t('students.edit')} onClick={() => setOpen('edit')}>
                      <I.edit />
                    </IconButton>
                  )
                }
              />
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
                      .join(', ')}
                  </Typography>
                  {canLeave && (
                    <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
                      {!readOnly && (
                        <Button variant="contained" onClick={() => setOpen('readmit')}>
                          {t('students.readmit')}
                        </Button>
                      )}
                      <Button component={RouterLink} to={`/students/${s.id}/certificate`} startIcon={<I.certificate />} color="inherit" variant="tonal">
                        {t('certificate.open')}
                      </Button>
                    </Stack>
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
                  {later
                    ? t('students.startsLater', { date: fmtDate(later.yearStart), class: later.sectionName, year: later.yearName })
                    : t('students.noClassThisYear', { year: selected.name })}
                </Alert>
              )}
              <Segments
                aria-label={s.name}
                value={tab}
                onChange={setTab}
                items={Object.entries(TABS).map(([value, icon]) => ({ value, icon, label: t(`students.tabs.${value}`) }))}
                sx={{ mb: 2.5 }}
              />
              {tab === 'studies' && <Studies s={s} history={history} year={selected} />}
              {tab === 'details' && (
                <Details s={s} own={own}>
                  {canLeave && active && !readOnly && (
                    <Button color="warning" variant="tonal" onClick={() => setOpen('leave')} sx={{ justifySelf: 'start' }}>
                      {t('students.markLeft')}
                    </Button>
                  )}
                </Details>
              )}
              {tab === 'diary' && <DiaryList studentId={s.id} canWrite={can(access, 'diary.write') && !readOnly && active && inClass && own} />}
              {tab === 'history' && (
                <HistoryTab
                  id={s.id}
                  onOpenYear={(yearId) => {
                    setYear(yearId);
                    setTab(FIRST);
                    window.scrollTo({ top: 0 });
                  }}
                />
              )}
              {tab === 'health' && <HealthTab studentId={s.id} canWrite={can(access, 'health.write') && active && !readOnly && own} />}

              {open === 'edit' && (
                <StudentForm student={s} onClose={close} onSubmit={(body) => update.mutateAsync(body).then(() => notify.success(t('common.saved')))} />
              )}
              {open === 'leave' && (
                <LeaveDialog
                  name={s.name}
                  since={[s.admissionDate, s.dob].filter(Boolean).sort().at(-1)}
                  onClose={close}
                  onSubmit={(body) => run(() => leave.mutateAsync(body), t('common.saved'))}
                />
              )}
              {open === 'readmit' && (
                <ReadmitDialog
                  name={s.name}
                  sectionId={s.enrollment?.classSectionId}
                  onClose={close}
                  onSubmit={async (section, year) => {
                    const ok = await run(() => readmit.mutateAsync({ classSectionId: section.id, year }));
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
