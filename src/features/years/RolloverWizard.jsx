import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { Alert, Box, Button, Checkbox, FormControlLabel, MenuItem, Stack, Step, StepLabel, Stepper, Switch, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useGet, useSend } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { EmptyState, PageHeader, Query } from '../../shared/components/ui';
import { BottomBar, Fact, Facts, Row, Rows, Section } from '../../shared/components/pieces';
import { useNotify } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { fmtDate, todayISO } from '../../shared/utils/format';
import { I } from '../../theme/icons';
import PromotionStep from './PromotionStep';
import YearFields from './YearFields';
import { suggestNext, yearProblems } from './yearForm';
import { addClass, fromPreview, sameNames, uid, withFreshChildren, withoutClass } from './plan';

const STEPS = ['details', 'classes', 'promotion', 'review'];

// Results help to decide who moves up: says so while marks are still missing. Nothing is typed yet, so nothing is lost by going there.
function MissingResults({ source }) {
  const { t } = useTranslation();
  const q = useGet('/results', { term: 'YEAR' }, { year: source.id });
  const count = q.data?.data.sections.filter((s) => s.missing.length).length;
  if (!count) return null;
  return (
    <Rows>
      <Row
        wait
        icon="marks"
        to="/marks/results?sectionId=all&term=YEAR"
        title={t('rollover.marksMissing', { count })}
        detail={t('rollover.marksMissingText')}
      />
    </Rows>
  );
}

function Details({ form, setForm, source, problems }) {
  const { t } = useTranslation();
  return (
    <Stack sx={{ gap: 2, maxWidth: 480 }}>
      <Typography sx={{ color: 'text.secondary' }}>{t('rollover.detailsHelp', { name: source.name })}</Typography>
      <YearFields form={form} setForm={setForm} problems={problems} />
      <MissingResults source={source} />
    </Stack>
  );
}

function Classes({ plan, setPlan, grades }) {
  const { t } = useTranslation();
  const [gradeId, setGradeId] = useState('');
  const [name, setName] = useState('');
  const twice = sameNames(plan.sections);
  const setSection = (i, patch) => setPlan({ ...plan, sections: plan.sections.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
  const add = (e) => {
    e.preventDefault();
    setPlan(addClass(plan, { key: `new-${uid()}`, gradeId, name: name.trim(), include: true }, grades));
    setName('');
    setGradeId('');
  };
  return (
    <Stack sx={{ gap: 2, maxWidth: 720 }}>
      <Typography sx={{ color: 'text.secondary' }}>{t('rollover.classesHelp')}</Typography>
      <Box sx={{ ml: -1.25 }}>
        {plan.sections.map((s, i) => {
          const problem = !s.include ? null : !s.name.trim() ? 'fieldErrors.REQUIRED' : twice.has(s.name.trim()) ? 'rollover.nameTwice' : null;
          const grade = grades.find((g) => g.id === s.gradeId)?.name;
          // A class that did not exist until now: whose subjects it gets.
          const like = s.include && s.likeId && plan.copy.subjects && plan.sections.find((x) => x.sourceId === s.likeId)?.name;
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
                helperText={problem ? t(problem) : like ? t('rollover.newLike', { name: like }) : undefined}
                onChange={(e) => setSection(i, { name: e.target.value })}
                slotProps={{ htmlInput: { 'aria-label': `${t('rollover.className')}: ${s.name}` } }}
              />
              <Typography variant="body2" sx={{ color: 'text.secondary', flex: '0 0 84px', overflowWrap: 'anywhere' }}>
                {grade}
              </Typography>
            </Stack>
          );
        })}
      </Box>
      <Section title={t('rollover.addClass')}>
        <Stack component="form" onSubmit={add} direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'flex-start' }}>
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
          <TextField
            size="small"
            label={t('classes.sectionName')}
            placeholder={t('classes.sectionExample')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            sx={{ flex: '1 1 150px' }}
          />
          <Button type="submit" startIcon={<I.add />} disabled={!gradeId || !name.trim()}>
            {t('common.add')}
          </Button>
        </Stack>
      </Section>
    </Stack>
  );
}

// What is taken over from the old year. Everything, unless somebody switches it off.
function Copy({ plan, setPlan }) {
  const { t } = useTranslation();
  const set = (k, v) => setPlan({ ...plan, copy: { ...plan.copy, [k]: v, ...(k === 'subjects' && !v ? { syllabus: false } : {}) } });
  const item = (k, label, disabled) => (
    <FormControlLabel
      sx={{ ml: 0, gap: 1 }}
      control={<Switch checked={plan.copy[k]} disabled={disabled} onChange={(e) => set(k, e.target.checked)} />}
      label={label}
    />
  );
  return (
    <Section title={t('rollover.takenOver')} note={t('rollover.copyNote')}>
      <Stack sx={{ gap: 1 }}>
        {item('subjects', t('rollover.copySubjects'))}
        {item('syllabus', t('rollover.copySyllabus'), !plan.copy.subjects)}
        {item('assignments', t('rollover.copyAssignments'))}
      </Stack>
    </Section>
  );
}

// When the new year begins: at once if its first day is here already, else by itself.
function StartNote({ year, source }) {
  const { t } = useTranslation();
  const now = year.startDate <= todayISO();
  return (
    <Alert severity={now ? 'warning' : 'info'}>
      {t(now ? 'rollover.startsNow' : 'rollover.startsLater', { name: year.name, old: source.name, date: fmtDate(year.startDate) })}
    </Alert>
  );
}

function Review({ plan, setPlan, source }) {
  const { t } = useTranslation();
  const count = (a) => plan.promotions.filter((p) => p.action === a).length;
  return (
    <Stack sx={{ gap: 3, maxWidth: 720 }}>
      <Section
        title={plan.name}
        note={`${fmtDate(plan.startDate)} – ${fmtDate(plan.endDate)}, ${t('rollover.reviewSections', { count: plan.sections.filter((s) => s.include).length })}`}
      >
        <Facts>
          {['promote', 'detain', 'leave', 'graduate'].map((a) => (
            <Fact key={a} label={t(`rollover.actions.${a}`)}>
              {t('classes.studentCount', { count: count(a) })}
            </Fact>
          ))}
        </Facts>
      </Section>
      <Copy plan={plan} setPlan={setPlan} />
      <StartNote year={plan} source={source} />
    </Stack>
  );
}

function Done({ summary, plan, source }) {
  const { t } = useTranslation();
  return (
    <Box sx={{ maxWidth: 640 }}>
      <PageHeader title={t(summary.activated ? 'rollover.startedTitle' : 'rollover.doneTitle', { name: summary.name })} />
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
      {!summary.activated && <StartNote year={plan} source={source} />}
      <Button sx={{ mt: 2 }} variant="contained" component={RouterLink} to="/years">
        {t('rollover.backToYears')}
      </Button>
    </Box>
  );
}

// Which step a refused plan has to be corrected in.
const STEP_OF = { YEAR_OVERLAP: 0, DUPLICATE: 0, VALIDATION: 0, NOT_FOUND: 0, ROLLOVER_INVALID: 2 };

function Wizard({ years, source, grades }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const notify = useNotify();
  const { refetch } = useYear();
  const [step, setStep] = useState(0);
  const [first] = useState(() => ({ sourceYearId: source.id, ...suggestNext(source) }));
  const [form, setForm] = useState(first);
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState(null);
  const [key] = useState(uid);
  useUnsaved((Boolean(plan) || form !== first) && !summary);
  const create = useSend((body) => api.post('/academic-years/rollover', body), { invalidate: ['/'] });

  if (summary) return <Done summary={summary} plan={plan} source={source} />;

  const problems = yearProblems(form, years);
  const included = plan?.sections.filter((s) => s.include) ?? [];
  const canNext = [
    !Object.keys(problems).length,
    included.length > 0 && included.every((s) => s.name.trim()) && !sameNames(included).size,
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
        if (plan) setPlan({ ...plan, ...meta });
        else setPlan(fromPreview(await preview(form), meta));
      }
      if (step < STEPS.length - 1) return goTo(step + 1);

      const fresh = withFreshChildren(plan, await preview(form));
      if (fresh) {
        setPlan(fresh);
        goTo(2);
        return notify.info(t('rollover.listChanged'));
      }
      const { sourceYearId, name, startDate, endDate, copy } = plan;
      const sections = plan.sections.map((s) => ({ ...s, name: s.name.trim() || s.key }));
      const promotions = plan.promotions.map((p) => ({
        enrollmentId: p.enrollmentId,
        action: p.action,
        targetKey: p.targetKey || null,
        reason: p.reason || null,
      }));
      const { data } = await create.mutateAsync({
        idempotencyKey: key,
        plan: { sourceYearId, name, startDate, endDate, copy, sections, promotions },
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
            <Box key={s} sx={{ flex: 1, height: 6, bgcolor: i <= step ? 'primary.main' : 'action.selected' }} />
          ))}
        </Stack>
      </Box>
      {step === 0 && <Details form={form} setForm={setForm} source={source} problems={problems} />}
      {step === 1 && <Classes plan={plan} setPlan={setPlan} grades={grades} />}
      {step === 2 && <PromotionStep plan={plan} setPlan={setPlan} />}
      {step === 3 && <Review plan={plan} setPlan={setPlan} source={source} />}
      <BottomBar sx={{ mt: 3 }}>
        <Button onClick={() => (step ? goTo(step - 1) : navigate('/years'))} disabled={busy}>
          {t(step ? 'common.back' : 'common.cancel')}
        </Button>
        <Button variant="contained" size="large" disabled={!canNext || busy} onClick={next} sx={{ flex: 1, maxWidth: 420 }}>
          {busy ? t(last ? 'common.saving' : 'common.loading') : last ? t('rollover.create') : t('common.next')}
        </Button>
      </BottomBar>
    </>
  );
}

export default function RolloverWizard() {
  const { t } = useTranslation();
  const years = useGet('/academic-years', undefined, { staleTime: 60000 });
  const grades = useGet('/grades');
  // Judged once, when the page opens: afterwards the wizard itself has made the next year.
  const [prepared, setPrepared] = useState(null);
  if (years.data && prepared === null) setPrepared(years.data.data.find((y) => y.status === 'planned') ?? false);
  return (
    <Query q={years}>
      {({ data }) =>
        prepared ? (
          <>
            <PageHeader back="/years" title={t('years.startNew')} />
            <EmptyState
              icon="years"
              title={t('rollover.plannedExists', { name: prepared.name })}
              text={t('rollover.plannedExistsText', { date: fmtDate(prepared.startDate) })}
              action={
                <Button variant="contained" component={RouterLink} to="/years">
                  {t('nav.years')}
                </Button>
              }
            />
          </>
        ) : data.length ? (
          <Query q={grades}>{({ data: levels }) => <Wizard years={data} source={data.find((y) => y.status === 'active') ?? data[0]} grades={levels} />}</Query>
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
