import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import {
  Alert,
  Box,
  Button,
  Card,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useGet, useSend } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { EmptyState, PageHeader, Query, SectionTitle } from '../../shared/components/ui';
import { useNotify } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { fmtDate } from '../../shared/utils/format';
import { useIcons } from '../../theme/LookContext';
import PromotionStep from './PromotionStep';
import YearFields from './YearFields';
import { suggestNext, yearProblems } from './yearForm';
import { addClass, fromPreview, sameNames, uid, withFreshChildren, withoutClass } from './plan';

const STEPS = ['details', 'classes', 'copy', 'promotion', 'review'];

function Details({ form, setForm, years, problems }) {
  const { t } = useTranslation();
  const planned = years.find((y) => y.status === 'planned');
  return (
    <Stack sx={{ gap: 2, maxWidth: 480 }}>
      {planned && (
        <Alert
          severity="info"
          action={
            <Button color="inherit" component={RouterLink} to="/years">
              {t('common.open')}
            </Button>
          }
        >
          {t('rollover.plannedExists', { name: planned.name })}
        </Alert>
      )}
      <TextField select label={t('rollover.sourceYear')} value={form.sourceYearId} onChange={(e) => setForm({ ...form, sourceYearId: Number(e.target.value) })}>
        {years.map((y) => (
          <MenuItem key={y.id} value={y.id}>
            {y.name}
          </MenuItem>
        ))}
      </TextField>
      <YearFields form={form} setForm={setForm} problems={problems} />
    </Stack>
  );
}

function Classes({ plan, setPlan, grades }) {
  const { t } = useTranslation();
  const I = useIcons();
  const [gradeId, setGradeId] = useState('');
  const [name, setName] = useState('');
  const twice = sameNames(plan.sections);
  const setSection = (i, patch) => setPlan({ ...plan, sections: plan.sections.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
  const add = (e) => {
    e.preventDefault();
    setPlan(addClass(plan, { key: `new-${uid()}`, sourceId: null, gradeId, name: name.trim(), include: true }, grades));
    setName('');
    setGradeId('');
  };
  return (
    <Stack sx={{ gap: 2, maxWidth: 720 }}>
      <Typography sx={{ color: 'text.secondary' }}>{t('rollover.classesHelp')}</Typography>
      <Card sx={{ p: 1 }}>
        {plan.sections.map((s, i) => {
          const problem = !s.include ? null : !s.name.trim() ? 'fieldErrors.REQUIRED' : twice.has(s.name.trim()) ? 'rollover.nameTwice' : null;
          const grade = grades.find((g) => g.id === s.gradeId)?.name;
          return (
            <Stack key={s.key} direction="row" sx={{ gap: 1, alignItems: 'center', py: 0.75 }}>
              <Checkbox
                checked={s.include}
                onChange={(e) => setSection(i, { include: e.target.checked })}
                slotProps={{ input: { 'aria-label': t('rollover.createClass', { name: s.name }) } }}
              />
              <TextField
                size="small"
                value={s.name}
                disabled={!s.include}
                error={Boolean(problem)}
                helperText={problem ? t(problem) : undefined}
                onChange={(e) => setSection(i, { name: e.target.value })}
                slotProps={{ htmlInput: { 'aria-label': `${t('rollover.className')}: ${s.name}` } }}
              />
              <Typography variant="body2" sx={{ color: 'text.secondary', flex: '0 0 84px', overflowWrap: 'anywhere' }}>
                {grade}
              </Typography>
            </Stack>
          );
        })}
      </Card>
      <Card sx={{ p: 2 }} component="form" onSubmit={add}>
        <SectionTitle>{t('rollover.addClass')}</SectionTitle>
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <TextField
            select
            size="small"
            label={t('classes.grade')}
            value={gradeId}
            onChange={(e) => {
              setGradeId(e.target.value);
              if (!name.trim()) setName(grades.find((g) => g.id === e.target.value)?.name ?? '');
            }}
            sx={{ flex: '1 1 150px' }}
          >
            {grades.map((g) => (
              <MenuItem key={g.id} value={g.id}>
                {g.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField size="small" label={t('classes.sectionName')} value={name} onChange={(e) => setName(e.target.value)} sx={{ flex: '1 1 150px' }} />
          <Button type="submit" startIcon={<I.add />} disabled={!gradeId || !name.trim()}>
            {t('common.add')}
          </Button>
        </Stack>
      </Card>
    </Stack>
  );
}

function Copy({ plan, setPlan }) {
  const { t } = useTranslation();
  const set = (k, v) => setPlan({ ...plan, copy: { ...plan.copy, [k]: v, ...(k === 'subjects' && !v ? { syllabus: false } : {}) } });
  const item = (k, label, disabled) => (
    <FormControlLabel control={<Switch checked={plan.copy[k]} disabled={disabled} onChange={(e) => set(k, e.target.checked)} />} label={label} />
  );
  return (
    <Stack sx={{ gap: 1, maxWidth: 720 }}>
      {item('subjects', t('rollover.copySubjects'))}
      {item('syllabus', t('rollover.copySyllabus'), !plan.copy.subjects)}
      {item('assignments', t('rollover.copyAssignments'))}
      <Alert severity="info">{t('rollover.copyNote')}</Alert>
    </Stack>
  );
}

function Review({ plan, setPlan }) {
  const { t } = useTranslation();
  const count = (a) => plan.promotions.filter((p) => p.action === a).length;
  const yes = (v) => t(v ? 'common.yes' : 'common.no');
  return (
    <Stack sx={{ gap: 2, maxWidth: 720 }}>
      <Card sx={{ p: 2, display: 'grid', gap: 1 }}>
        <Typography variant="h2">{plan.name}</Typography>
        <Typography sx={{ color: 'text.secondary' }}>
          {fmtDate(plan.startDate)} – {fmtDate(plan.endDate)}
        </Typography>
        <Typography>{t('rollover.reviewSections', { count: plan.sections.filter((s) => s.include).length })}</Typography>
        <Typography>
          {t('rollover.reviewCopy', { subjects: yes(plan.copy.subjects), syllabus: yes(plan.copy.syllabus), teachers: yes(plan.copy.assignments) })}
        </Typography>
        <Typography>
          {t('rollover.reviewPromotions', { promote: count('promote'), detain: count('detain'), leave: count('leave'), graduate: count('graduate') })}
        </Typography>
      </Card>
      <FormControlLabel
        control={<Switch checked={plan.activate} onChange={(e) => setPlan({ ...plan, activate: e.target.checked })} />}
        label={t('rollover.activateNow')}
      />
      <Alert severity={plan.activate ? 'warning' : 'info'}>{plan.activate ? t('rollover.activateNowText') : t('rollover.activateLaterText')}</Alert>
    </Stack>
  );
}

function Done({ summary }) {
  const { t } = useTranslation();
  return (
    <Box sx={{ maxWidth: 640 }}>
      <PageHeader title={t('rollover.doneTitle', { name: summary.name })} />
      <Alert severity="success" sx={{ mb: 2 }}>
        {t('rollover.doneText', {
          sections: summary.sections,
          subjects: summary.subjects,
          topics: summary.topics,
          assignments: summary.assignments,
          promoted: summary.promotions.promote,
          detained: summary.promotions.detain,
        })}
      </Alert>
      {!summary.activated && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {t('rollover.activateLaterText')}
        </Alert>
      )}
      <Button variant="contained" component={RouterLink} to="/years">
        {t('rollover.backToYears')}
      </Button>
    </Box>
  );
}

// Which step a refused plan has to be corrected in.
const STEP_OF = { YEAR_OVERLAP: 0, DUPLICATE: 0, VALIDATION: 0, NOT_FOUND: 0, ROLLOVER_INVALID: 3 };

function Wizard({ years, source, grades }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const notify = useNotify();
  const { refetch } = useYear();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => ({ sourceYearId: source.id, ...suggestNext(source) }));
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState(null);
  const [key] = useState(uid);
  useUnsaved(Boolean(plan) && !summary);
  const create = useSend((body) => api.post('/academic-years/rollover', body), { invalidate: ['/'] });

  if (summary) return <Done summary={summary} />;

  const problems = yearProblems(form, years);
  const included = plan?.sections.filter((s) => s.include) ?? [];
  const canNext = [
    !Object.keys(problems).length,
    included.length > 0 && included.every((s) => s.name.trim()) && !sameNames(included).size,
    true,
    plan && !withoutClass(plan.promotions, plan.sections).length,
    true,
  ][step];
  const goTo = (s) => {
    setStep(s);
    window.scrollTo({ top: 0 });
  };
  const preview = async (f) => (await api.post('/academic-years/rollover/preview', { ...f, name: f.name.trim() })).data;

  const next = async () => {
    setBusy(true);
    try {
      if (step === 0) {
        // Coming back to correct a date must not throw away the choices of the later steps.
        const meta = { name: form.name.trim(), startDate: form.startDate, endDate: form.endDate };
        if (plan?.sourceYearId === form.sourceYearId) setPlan({ ...plan, ...meta });
        else setPlan(fromPreview(await preview(form), meta));
      }
      if (step < STEPS.length - 1) return goTo(step + 1);

      const fresh = withFreshChildren(plan, await preview(form));
      if (fresh) {
        setPlan(fresh);
        goTo(3);
        return notify.info(t('rollover.listChanged'));
      }
      const { sourceYearId, name, startDate, endDate, activate, copy } = plan;
      const sections = plan.sections.map((s) => ({ ...s, name: s.name.trim() || s.key }));
      const promotions = plan.promotions.map((p) => ({
        enrollmentId: p.enrollmentId,
        action: p.action,
        targetKey: p.targetKey || null,
        reason: p.reason || null,
      }));
      const { data } = await create.mutateAsync({
        idempotencyKey: key,
        plan: { sourceYearId, name, startDate, endDate, activate, copy, sections, promotions },
      });
      setSummary(data);
      return window.scrollTo({ top: 0 });
    } catch (err) {
      if (step === STEPS.length - 1 && err.code in STEP_OF) {
        refetch(); // another year may have been added meanwhile: its name and dates explain the refusal
        goTo(STEP_OF[err.code]);
      }
      return notify.error(err);
    } finally {
      setBusy(false);
    }
  };

  const last = step === STEPS.length - 1;
  return (
    <>
      <PageHeader back="/years" title={t('years.startNew')} help={t('help.rollover')} />
      <Stepper activeStep={step} alternativeLabel sx={{ mb: 3, display: { xs: 'none', md: 'flex' } }}>
        {STEPS.map((s) => (
          <Step key={s}>
            <StepLabel>{t(`rollover.steps.${s}`)}</StepLabel>
          </Step>
        ))}
      </Stepper>
      <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 2 }}>
        <Typography sx={{ fontWeight: 700 }}>
          {t('rollover.stepOf', { step: step + 1, total: STEPS.length, name: t(`rollover.steps.${STEPS[step]}`) })}
        </Typography>
        <Stack direction="row" aria-hidden sx={{ gap: 0.5, mt: 1 }}>
          {STEPS.map((s, i) => (
            <Box key={s} sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: i <= step ? 'primary.main' : 'action.selected' }} />
          ))}
        </Stack>
      </Box>
      {step === 0 && <Details form={form} setForm={setForm} years={years} problems={problems} />}
      {step === 1 && <Classes plan={plan} setPlan={setPlan} grades={grades} />}
      {step === 2 && <Copy plan={plan} setPlan={setPlan} />}
      {step === 3 && <PromotionStep plan={plan} setPlan={setPlan} />}
      {step === 4 && <Review plan={plan} setPlan={setPlan} />}
      <Paper
        elevation={4}
        sx={{
          display: 'flex',
          gap: 1,
          mt: 3,
          p: 1,
          position: 'sticky',
          bottom: { xs: 'calc(80px + env(safe-area-inset-bottom, 0px))', md: 16 },
          zIndex: 5,
          maxWidth: 720,
        }}
      >
        <Button onClick={() => (step ? goTo(step - 1) : navigate('/years'))} disabled={busy}>
          {t(step ? 'common.back' : 'common.cancel')}
        </Button>
        <Button variant="contained" size="large" disabled={!canNext || busy} onClick={next} sx={{ flex: 1 }}>
          {busy ? t(last ? 'common.saving' : 'common.loading') : last ? t('rollover.create') : t('common.next')}
        </Button>
      </Paper>
    </>
  );
}

export default function RolloverWizard() {
  const { t } = useTranslation();
  const { current } = useYear();
  const years = useGet('/academic-years', undefined, { staleTime: 60000 });
  const grades = useGet('/grades');
  return (
    <Query q={years}>
      {({ data }) =>
        data.length ? (
          <Query q={grades}>
            {({ data: levels }) => (
              <Wizard years={data} source={data.find((y) => y.id === current?.id) ?? data.find((y) => y.status !== 'planned') ?? data[0]} grades={levels} />
            )}
          </Query>
        ) : (
          <>
            <PageHeader back="/years" title={t('years.startNew')} />
            <EmptyState
              icon="years"
              title={t('rollover.noYear')}
              action={
                <Button variant="contained" component={RouterLink} to="/years">
                  {t('years.add')}
                </Button>
              }
            />
          </>
        )
      }
    </Query>
  );
}
