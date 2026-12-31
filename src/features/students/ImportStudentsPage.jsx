import { useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Alert, Box, Button, LinearProgress, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import Segments from '../../shared/components/Segments';
import { api, inYear } from '../../api/client';
import { contentKey, withKey } from '../../api/once';
import { invalidate } from '../../api/queryClient';
import { useYear } from '../../app/YearContext';
import { PageHeader } from '../../shared/components/ui';
import { Row, Rows, Section } from '../../shared/components/pieces';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { I } from '../../theme/icons';
import { AdmissionYear, useAdmissionYear } from '../years/AdmissionYear';
import { chunks, isReady, toImport } from './importRows';

// Sheet columns → the form's field names, so problems read "Date of birth: …" instead of "date_of_birth: …".
const FIELD = {
  name: 'students.fields.name',
  class: 'students.fields.class',
  gender: 'students.fields.gender',
  date_of_birth: 'students.fields.dob',
  approx_age: 'students.fields.approxAge',
  guardian_name: 'students.fields.guardianName',
  guardian_phone: 'students.fields.guardianPhone',
  father_name: 'students.fields.fatherName',
  mother_name: 'students.fields.motherName',
  address: 'students.fields.address',
  gr_number: 'students.fields.grNumber',
  admission_date: 'students.fields.admissionDate',
  aadhaar: 'students.fields.aadhaar',
};
const AFFECTED = ['/students', '/sections', '/attendance', '/today', '/dashboard', '/marks'];
const PAGE = 50;

// The rows of one kind (with problems, or ready), a page at a time: a file may have 2,000 children.
function Found({ rows }) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(PAGE);
  return (
    <>
      <Rows>
        {rows.slice(0, shown).map((r) => (
          <Row
            key={r.row}
            title={[r.data.name, r.data.className].filter(Boolean).join(', ') || '–'}
            detail={
              <Box component="span" sx={{ color: 'error.main' }}>
                {Object.entries(r.errors)
                  .map(([k, code]) => `${FIELD[k] ? t(FIELD[k]) : k}: ${t(`fieldErrors.${code}`, { defaultValue: t('fieldErrors.INVALID') })}`)
                  .join('. ')}
              </Box>
            }
            end={`${t('import.row')} ${r.row}`}
          />
        ))}
      </Rows>
      {rows.length > shown && (
        <Box sx={{ textAlign: 'center', pt: 2 }}>
          <Button variant="tonal" onClick={() => setShown((n) => n + PAGE)}>
            {t('common.showMore', { shown, total: rows.length })}
          </Button>
        </Box>
      )}
    </>
  );
}

// Download template → choose the filled file → see the rows with problems first → import the good rows.
export default function ImportStudentsPage() {
  const { t } = useTranslation();
  const notify = useNotify();
  const run = useAction();
  const { readOnly } = useYear();
  const { year, choice } = useAdmissionYear();
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [checking, setChecking] = useState(false);
  const [preview, setPreview] = useState(null); // { rows, imported }: rows that are not imported yet
  const [progress, setProgress] = useState(null); // { done, total } while importing
  const [tab, setTab] = useState('problems');
  useUnsaved(Boolean(progress));

  const check = async (chosen) => {
    const fd = new FormData();
    fd.append('file', chosen);
    setChecking(true);
    setPreview(null);
    const res = await run(() => api.post('/students-import/preview', fd, inYear(year)));
    setChecking(false);
    if (!res) return;
    const { rows } = res.data;
    setPreview({ rows, imported: 0 });
    setTab(rows.some((r) => !isReady(r) && !r.already) ? 'problems' : 'ready');
  };
  const choose = async (e) => {
    const [picked] = e.target.files;
    e.target.value = ''; // the same file again, after correcting it, must be read again
    if (!picked) return;
    // A copy in memory: a file that is changed on the disk meanwhile could not be sent a second time.
    const copy = await picked.arrayBuffer().then(
      (b) => new File([b], picked.name, { type: picked.type }),
      () => picked,
    );
    setFile(copy);
    check(copy);
  };

  const ready = preview?.rows.filter(isReady) ?? [];
  const already = preview?.rows.filter((r) => r.already).length ?? 0; // a corrected file is chosen whole again
  const problems = preview?.rows.filter((r) => !isReady(r) && !r.already) ?? [];

  // In parts, so that a long list is not lost to one slow answer; what is imported leaves the list, and after a problem
  // "Import" goes on with the rest. A part that was saved although its answer got lost is not added a second time.
  const importReady = async () => {
    const total = ready.length;
    let done = 0;
    setProgress({ done, total });
    for (const part of chunks(ready)) {
      try {
        const rows = part.map(toImport);
        await api.post('/students-import', { rows }, withKey(contentKey(year ? { year, rows } : rows), inYear(year)));
      } catch (err) {
        notify.error(err);
        break;
      }
      done += part.length;
      const saved = new Set(part.map((r) => r.row));
      setPreview((p) => ({ rows: p.rows.filter((r) => !saved.has(r.row)), imported: p.imported + part.length }));
      setProgress({ done, total });
    }
    setProgress(null);
    if (done) invalidate(AFFECTED);
    if (done === total) {
      notify.success(t('import.done', { count: total }));
      setTab('problems');
    }
  };

  const summary = () => {
    const total = preview.rows.length - already;
    if (!total) return already ? ['success', t('import.nothingNew')] : ['error', t('import.emptyFile')];
    if (!ready.length) return ['error', t('import.noneReady', { total })];
    if (!problems.length) return ['success', t('import.allReady', { total })];
    return ['warning', t('import.summary', { valid: ready.length, total })];
  };
  const finished = preview?.imported > 0 && !ready.length && !progress;
  const [severity, text] = preview && !finished ? summary() : [];

  return (
    <>
      <PageHeader title={t('import.title')} back="/students" help={t('help.import')} />
      <Stack sx={{ gap: 3.5, maxWidth: 820 }}>
        {readOnly && <Alert severity="warning">{t('errors.YEAR_CLOSED')}</Alert>}
        {/* The classes in the file are those of this year: another year means another check. */}
        {choice && !progress && (
          <Box sx={{ maxWidth: 480 }}>
            <AdmissionYear choice={choice} onChange={() => (setFile(null), setPreview(null))} />
          </Box>
        )}
        <Section title={t('import.step1')}>
          <Typography sx={{ color: 'text.secondary', mb: 2 }}>{t('import.step1Text')}</Typography>
          <Button
            data-find="template"
            startIcon={<I.download />}
            variant="tonal"
            onClick={() => run(() => api.download('/students-import/template', undefined, 'students-template.xlsx', inYear(year)))}
          >
            {t('import.downloadTemplate')}
          </Button>
        </Section>
        <Section title={t('import.step2')}>
          <input ref={input} hidden type="file" accept=".xlsx,.csv" onChange={choose} />
          <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
            <Button
              startIcon={<I.upload />}
              variant={preview && ready.length ? 'tonal' : 'contained'}
              disabled={checking || Boolean(progress) || readOnly}
              onClick={() => input.current.click()}
            >
              {t('import.chooseFile')}
            </Button>
            {file && !preview && !checking && <Button onClick={() => check(file)}>{t('import.checkAgain')}</Button>}
            {file && <Typography sx={{ overflowWrap: 'anywhere' }}>{t('import.fileChosen', { name: file.name })}</Typography>}
          </Stack>
          {checking && (
            <Box role="status" sx={{ mt: 2 }}>
              <Typography gutterBottom>{t('import.checking')}</Typography>
              <LinearProgress aria-label={t('import.checking')} />
            </Box>
          )}
        </Section>
        {preview && (
          <Section title={t('import.step3')}>
            <Stack sx={{ gap: 2 }}>
              {preview.imported > 0 && !progress && (
                <Alert
                  severity="success"
                  action={
                    <Button color="inherit" component={RouterLink} to="/students">
                      {t('import.seeStudents')}
                    </Button>
                  }
                >
                  {t('import.done', { count: preview.imported })}
                </Alert>
              )}
              {finished
                ? problems.length > 0 && <Alert severity="warning">{t('import.leftOver')}</Alert>
                : !progress && <Alert severity={severity}>{text}</Alert>}
              {already > 0 && already < preview.rows.length && !progress && <Alert severity="info">{t('import.already', { count: already })}</Alert>}
              {progress ? (
                <Box role="status">
                  <Typography gutterBottom>{t('import.progress', progress)}</Typography>
                  <LinearProgress variant="determinate" value={(100 * progress.done) / progress.total} aria-label={t('import.title')} />
                </Box>
              ) : (
                ready.length > 0 && (
                  <Button variant="contained" size="large" onClick={importReady} disabled={readOnly} sx={{ alignSelf: { sm: 'flex-start' } }}>
                    {t('import.importValid', { count: ready.length })}
                  </Button>
                )
              )}
              {problems.length > 0 && ready.length > 0 && (
                <Segments
                  aria-label={t('import.title')}
                  value={tab}
                  onChange={setTab}
                  items={[
                    { value: 'problems', label: t('import.showProblems', { count: problems.length }) },
                    { value: 'ready', label: t('import.showReady', { count: ready.length }) },
                  ]}
                />
              )}
              {problems.length + ready.length > 0 && (
                <Found key={tab} rows={(problems.length && ready.length ? tab === 'problems' : problems.length) ? problems : ready} />
              )}
            </Stack>
          </Section>
        )}
      </Stack>
    </>
  );
}
