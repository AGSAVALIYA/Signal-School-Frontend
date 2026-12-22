import { memo, useCallback, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import {
  Box,
  Button,
  Card,
  IconButton,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useYear } from '../../app/YearContext';
import { useAuth } from '../../app/AuthContext';
import { can } from '../../shared/utils/permissions';
import { EmptyState, ErrorState, Loading, PageHeader, Query } from '../../shared/components/ui';
import SectionSelect, { useSections } from '../../shared/components/SectionSelect';
import { useAction } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import useDraft from '../../shared/hooks/useDraft';
import { useIcons } from '../../theme/LookContext';
import SaveButton from '../../shared/components/SaveButton';
import useJustNow from '../../shared/hooks/useJustNow';
import { TERMS, markProblem, num } from './marks';

// Enter goes to the same box of the next child, as in a spreadsheet.
const toNextChild = (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const same = [...e.currentTarget.closest('[data-marks]').querySelectorAll(`input[name="${e.currentTarget.name}"]`)];
  same[same.indexOf(e.currentTarget) + 1]?.focus();
};
// Scrolling the page over a focused number box must not change the marks.
const leaveOnWheel = (e) => e.currentTarget.blur();

// One child's inputs. Memoised: a keystroke re-renders only that child's row, not ~200 text fields
// (typing lagged ~190 ms per key on a slow phone before).
const MarkRow = memo(function MarkRow({ r, i, phone, readOnly, term, onSet }) {
  const { t } = useTranslation();
  const I = useIcons();
  const problem = markProblem(r);
  // Phones: most children get no remark, so its box opens on demand and more children fit on the screen.
  // Once open it stays, also while its text is deleted to write it anew.
  const [remark, setRemark] = useState(r.remarks ? 'there' : null);
  if (r.remarks && !remark) setRemark('there');
  // One input per field; `label` is visible on phones (stacked layout) and the accessible name on tables.
  const input = (key, { width, numeric, upper, maxLength, autoFocus } = {}) => (
    <TextField
      autoFocus={autoFocus}
      size="small"
      name={key}
      label={phone ? t(`marks.${key}`) : undefined}
      type={numeric ? 'number' : 'text'}
      value={r[key] ?? ''}
      error={problem?.field === key}
      helperText={problem?.field === key ? t(`fieldErrors.${problem.code}`) : undefined}
      onChange={(e) => onSet(i, key, upper ? e.target.value.toUpperCase().slice(0, 5) : e.target.value)}
      disabled={readOnly}
      sx={width ? { width } : undefined}
      slotProps={{
        htmlInput: {
          'aria-label': `${r.name}: ${t(`marks.${key}`)}`,
          onKeyDown: toNextChild,
          maxLength,
          ...(numeric ? { inputMode: 'decimal', min: 0, step: 'any', onWheel: leaveOnWheel } : {}),
        },
      }}
    />
  );
  const card = (
    <IconButton component={RouterLink} to={`/report-card/${r.studentId}?term=${term}`} aria-label={t('marks.reportCardOf', { name: r.name })}>
      <I.print />
    </IconButton>
  );
  if (phone)
    return (
      <Box id={`marks-${r.enrollmentId}`} sx={{ p: 2, pt: 1, borderBottom: 1, borderColor: 'divider', display: 'grid', gap: 1, scrollMarginTop: 80 }}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography sx={{ fontWeight: 600 }}>
            {r.rollNumber ? `${r.rollNumber}. ` : ''}
            {r.name}
          </Typography>
          {card}
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
          {input('grade', { upper: true })}
          {input('marks', { numeric: true })}
          {input('maxMarks', { numeric: true })}
        </Box>
        {remark ? (
          <Box sx={{ mt: 0.5 }}>{input('remarks', { maxLength: 500, autoFocus: remark === 'tapped' })}</Box>
        ) : (
          !readOnly && (
            <Button
              size="small"
              startIcon={<I.add />}
              aria-label={`${r.name}: ${t('marks.addRemark')}`}
              onClick={() => setRemark('tapped')}
              sx={{ justifySelf: 'start', ml: -1, my: -0.5 }}
            >
              {t('marks.addRemark')}
            </Button>
          )
        )}
      </Box>
    );
  return (
    <TableRow id={`marks-${r.enrollmentId}`}>
      <TableCell>{r.rollNumber ?? ''}</TableCell>
      <TableCell sx={{ minWidth: 160 }}>{r.name}</TableCell>
      <TableCell>{input('grade', { width: 90, upper: true })}</TableCell>
      <TableCell>{input('marks', { width: 110, numeric: true })}</TableCell>
      <TableCell>{input('maxMarks', { width: 110, numeric: true })}</TableCell>
      <TableCell sx={{ minWidth: 200 }}>{input('remarks', { maxLength: 500 })}</TableCell>
      <TableCell padding="none">{card}</TableCell>
    </TableRow>
  );
});

function MarksSheet({ data, term, onSave, readOnly, aboveTabs }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const [rows, setRows, { touched, commit }] = useDraft(data, (d) => d.rows);
  const [allMax, setAllMax] = useState('');
  const [saving, setSaving] = useState(false);
  const [just, sayJust] = useJustNow();
  useUnsaved(touched);
  const set = useCallback((i, k, v) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r))), [setRows]);
  const wrong = rows.find(markProblem);
  const badMax = allMax !== '' && markProblem({ maxMarks: allMax });
  const save = async () => {
    setSaving(true);
    const ok = await onSave(
      rows.map((r) => ({
        enrollmentId: r.enrollmentId,
        grade: r.grade?.trim() || null,
        marks: num(r.marks),
        maxMarks: num(r.maxMarks),
        remarks: r.remarks?.trim() || null,
      })),
    );
    // What was typed while the save was on its way stays, and stays "not saved yet".
    if (ok) {
      commit(rows);
      sayJust(t('common.saved'));
    }
    setSaving(false);
  };
  if (!rows.length) return <EmptyState icon="students" title={t('marks.noChildren')} />;
  const row = (r, i) => <MarkRow key={r.enrollmentId} r={r} i={i} phone={phone} readOnly={readOnly} term={term} onSet={set} />;
  return (
    <Card sx={{ overflow: 'visible' }} data-marks>
      {!readOnly && (
        <Stack direction="row" sx={{ gap: 1, p: 2, alignItems: 'flex-start', borderBottom: 1, borderColor: 'divider' }}>
          <TextField
            size="small"
            type="number"
            label={t('marks.maxForAll')}
            value={allMax}
            error={Boolean(badMax)}
            helperText={badMax ? t('fieldErrors.INVALID') : undefined}
            onChange={(e) => setAllMax(e.target.value)}
            sx={{ flex: '1 1 200px', maxWidth: 320 }}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { inputMode: 'decimal', min: 1, step: 'any', onWheel: leaveOnWheel } }}
          />
          <Button variant="outlined" disabled={!allMax || Boolean(badMax)} onClick={() => setRows((rs) => rs.map((r) => ({ ...r, maxMarks: allMax })))}>
            {t('marks.applyToAll')}
          </Button>
        </Stack>
      )}
      {phone ? (
        // Phones: one block per child, no sideways scrolling.
        <Box>{rows.map(row)}</Box>
      ) : (
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>{t('common.name')}</TableCell>
                <TableCell>{t('marks.grade')}</TableCell>
                <TableCell>{t('marks.marks')}</TableCell>
                <TableCell>{t('marks.maxMarks')}</TableCell>
                <TableCell>{t('marks.remarks')}</TableCell>
                <TableCell padding="none" aria-label={t('marks.reportCard')} />
              </TableRow>
            </TableHead>
            <TableBody>{rows.map(row)}</TableBody>
          </Table>
        </Box>
      )}
      {!readOnly && (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          sx={{
            gap: 1,
            p: 2,
            alignItems: { xs: 'stretch', sm: 'center' },
            position: 'sticky',
            zIndex: 2,
            bottom: { xs: aboveTabs ? 'calc(72px + env(safe-area-inset-bottom, 0px))' : 0, md: 0 },
            bgcolor: 'background.paper',
            borderTop: 1,
            borderColor: 'divider',
            borderRadius: 'inherit',
          }}
        >
          {wrong ? (
            <Button
              color="error"
              onClick={() => {
                const box = document.getElementById(`marks-${wrong.enrollmentId}`);
                box.scrollIntoView({ behavior: 'smooth', block: 'center' });
                box.querySelector(`input[name="${markProblem(wrong).field}"]`).focus({ preventScroll: true });
              }}
            >
              {t('marks.checkChild', { name: wrong.name })}
            </Button>
          ) : (
            touched && !saving && <Typography sx={{ color: 'text.secondary' }}>{t('marks.unsaved')}</Typography>
          )}
          <SaveButton
            saving={saving}
            saved={!touched && just}
            disabled={saving || Boolean(wrong)}
            onClick={save}
            sx={{ order: { sm: -1 }, width: { sm: 220 } }}
          >
            {t('common.save')}
          </SaveButton>
        </Stack>
      )}
    </Card>
  );
}

export default function MarksPage() {
  const { t } = useTranslation();
  const { sections: all, isPending: sectionsLoading, error: sectionsError, refetch } = useSections();
  const { readOnly } = useYear();
  const { role } = useAuth();
  const run = useAction();
  // Teachers only see the subjects they teach (the server refuses the rest anyway).
  const mine = useGet(role === 'teacher' ? '/today' : null);
  const mySubjects = role === 'teacher' ? new Set((mine.data?.data.subjects || []).map((s) => s.id)) : null;
  const sections = mySubjects
    ? all.map((s) => ({ ...s, Subjects: (s.Subjects || []).filter((x) => mySubjects.has(x.id)) })).filter((s) => s.Subjects.length)
    : all;
  // Class, subject and term are part of the address: coming back from a report card opens the same sheet.
  const [params, setParams] = useSearchParams();
  const section = sections.find((s) => s.id === Number(params.get('sectionId'))) || sections[0];
  const subjects = section?.Subjects || [];
  const subject = (subjects.find((s) => s.id === Number(params.get('subjectId'))) || subjects[0])?.id;
  const term = TERMS.includes(params.get('term')) ? params.get('term') : 'S1';
  const show = (patch) => setParams({ sectionId: section?.id, subjectId: subject, term, ...patch }, { replace: true, preventScrollReset: true });
  const q = useGet(subject ? '/marks' : null, { subjectId: subject, term });
  const save = useSend((entries) => api.put('/marks', { subjectId: subject, term, entries }), { invalidate: ['/marks', '/report-cards', '/students'] });
  const error = (!all.length && sectionsError) || (!mine.data && mine.error);
  return (
    <>
      <PageHeader title={t('nav.marks')} />
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          mb: 2,
          gridTemplateColumns: { xs: '1fr 1fr', sm: '2fr 2fr 1fr' },
          '& > :first-of-type': { gridColumn: { xs: '1 / -1', sm: 'auto' } },
        }}
      >
        <SectionSelect
          filter={(s) => sections.some((x) => x.id === s.id)}
          value={section?.id ?? ''}
          onChange={(v) => {
            // The same subject in the next class, when it is taught there.
            const name = subjects.find((s) => s.id === subject)?.name;
            const next = sections.find((s) => s.id === v)?.Subjects || [];
            show({ sectionId: v, subjectId: (next.find((s) => s.name === name) || next[0])?.id ?? '' });
          }}
        />
        <TextField select label={t('marks.subject')} value={subject ?? ''} onChange={(e) => show({ subjectId: e.target.value })}>
          {subjects.map((s) => (
            <MenuItem key={s.id} value={s.id}>
              {s.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField select label={t('marks.term')} value={term} onChange={(e) => show({ term: e.target.value })}>
          {TERMS.map((x) => (
            <MenuItem key={x} value={x}>
              {t(`marks.terms.${x}`)}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      {error ? (
        <ErrorState error={error} onRetry={() => (refetch(), mine.isError && mine.refetch())} />
      ) : sectionsLoading || mine.isLoading ? (
        <Loading />
      ) : !subject ? (
        <EmptyState icon="marks" title={t('marks.noSubjects')} />
      ) : (
        <Query q={q}>
          {({ data }) => (
            <MarksSheet
              key={`${subject}-${term}`}
              data={data}
              term={term}
              readOnly={readOnly || !can(role, 'marks.write')}
              aboveTabs={role === 'teacher'}
              onSave={(entries) => run(() => save.mutateAsync(entries))}
            />
          )}
        </Query>
      )}
    </>
  );
}
