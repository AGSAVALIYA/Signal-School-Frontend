import { memo, useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
import {
  Box,
  Button,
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
import { BESIDE } from '../../shared/components/fields';
import { Block, Blocks, BottomBar, TableBox } from '../../shared/components/pieces';
import SectionSelect, { useSections } from '../../shared/components/SectionSelect';
import { useAction } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import useDraft from '../../shared/hooks/useDraft';
import { I } from '../../theme/icons';
import SaveButton from '../../shared/components/SaveButton';
import useJustNow from '../../shared/hooks/useJustNow';
import { LastYearMarks } from '../years/YearPhase';
import MarksTabs from './MarksTabs';
import TermSelect from './TermSelect';
import { kept } from '../../shared/utils/kept';
import { typedNumber } from '../../shared/utils/number';
import { TERMS, changedRows, markProblem, withChanges } from './marks';

// Enter goes to the same box of the next child, as in a spreadsheet.
const toNextChild = (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const same = [...e.currentTarget.closest('[data-marks]').querySelectorAll(`input[name="${e.currentTarget.name}"]`)];
  same[same.indexOf(e.currentTarget) + 1]?.focus();
};

// One child's inputs. Memoised: a keystroke re-renders only that child's row, not ~200 text fields
// (typing lagged ~190 ms per key on a slow phone before).
const MarkRow = memo(function MarkRow({ r, i, phone, readOnly, term, onSet }) {
  const { t } = useTranslation();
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
          inputMode: numeric ? 'decimal' : undefined,
        },
      }}
    />
  );
  const card = (
    <IconButton component={RouterLink} to={`/report-card/${r.studentId}?term=${term}&kind=marks`} aria-label={t('marks.reportCardOf', { name: r.name })}>
      <I.print />
    </IconButton>
  );
  if (phone)
    return (
      <Block id={`marks-${r.enrollmentId}`} sx={{ pt: 0.5, display: 'grid', gap: 1, scrollMarginTop: 80 }}>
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
      </Block>
    );
  return (
    <TableRow id={`marks-${r.enrollmentId}`}>
      <TableCell>{r.rollNumber ?? ''}</TableCell>
      <TableCell sx={{ minWidth: 160 }}>{r.name}</TableCell>
      <TableCell>{input('grade', { width: 90, upper: true })}</TableCell>
      <TableCell>{input('marks', { width: 96, numeric: true })}</TableCell>
      <TableCell>{input('maxMarks', { width: 96, numeric: true })}</TableCell>
      <TableCell sx={{ minWidth: 170 }}>{input('remarks', { maxLength: 500 })}</TableCell>
      <TableCell padding="none">{card}</TableCell>
    </TableRow>
  );
});

function MarksSheet({ data, term, name, onSave, readOnly }) {
  const { t } = useTranslation();
  const theme = useTheme();
  // The table needs some 780 px: not there on a phone, and neither on a small computer beside the menu.
  const phone = useMediaQuery(`(max-width: 819px), (min-width: ${theme.breakpoints.values.md}px) and (max-width: 1129px)`);
  const [rows, setRows, { touched, commit }] = useDraft(data, (d) => d.rows);
  const [allMax, setAllMax] = useState('');
  const [saving, setSaving] = useState(false);
  const [just, sayJust] = useJustNow();
  // Not lost when the phone drops the page or the session ends while somebody types.
  const [before] = useState(() => (readOnly ? null : kept.get(name)));
  useEffect(() => {
    if (before) setRows((rs) => withChanges(rs, before));
  }, [before, setRows]);
  useEffect(() => kept.set(name, touched ? changedRows(rows, data.rows) : null), [name, touched, rows, data]);
  useUnsaved(
    touched,
    useCallback(() => kept.set(name, null), [name]),
  );
  const set = useCallback((i, k, v) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r))), [setRows]);
  const wrong = rows.find(markProblem);
  const badMax = allMax !== '' && markProblem({ maxMarks: allMax });
  const save = async () => {
    setSaving(true);
    const ok = await onSave(
      rows.map((r) => ({
        enrollmentId: r.enrollmentId,
        grade: r.grade?.trim() || null,
        marks: typedNumber(r.marks),
        maxMarks: typedNumber(r.maxMarks),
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
    <Box data-marks>
      {!readOnly && (
        <Stack direction="row" sx={{ gap: 1, pb: 2, alignItems: 'flex-start' }}>
          <TextField
            size="small"
            label={t('marks.maxForAll')}
            value={allMax}
            error={Boolean(badMax)}
            helperText={badMax ? t('fieldErrors.INVALID') : undefined}
            onChange={(e) => setAllMax(e.target.value)}
            sx={{ flex: '1 1 200px', maxWidth: 320 }}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { inputMode: 'decimal' } }}
          />
          <Button
            variant="tonal"
            disabled={!allMax || Boolean(badMax)}
            onClick={() => setRows((rs) => rs.map((r) => ({ ...r, maxMarks: allMax })))}
            sx={BESIDE}
          >
            {t('marks.applyToAll')}
          </Button>
        </Stack>
      )}
      {phone ? (
        // Phones: one block per child, no sideways scrolling.
        <Blocks>{rows.map(row)}</Blocks>
      ) : (
        <TableBox>
          <Table size="small" sx={{ '& td, & th': { px: 1 } }}>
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
        </TableBox>
      )}
      {!readOnly && (
        <BottomBar sx={{ flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'stretch', sm: 'center' } }}>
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
        </BottomBar>
      )}
    </Box>
  );
}

export default function MarksPage() {
  const { t } = useTranslation();
  const { sections: all, isPending: sectionsLoading, error: sectionsError, refetch } = useSections();
  const { readOnly } = useYear();
  const { role, access } = useAuth();
  const run = useAction();
  // Teachers only see the subjects they teach (the server refuses the rest anyway).
  const mine = useGet(role === 'teacher' ? '/today' : null);
  const mySubjects = role === 'teacher' ? new Set((mine.data?.data.subjects || []).map((s) => s.subjectId)) : null;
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
  const save = useSend((entries) => api.put('/marks', { subjectId: subject, term, entries }), {
    invalidate: ['/marks', '/results', '/report-cards', '/students'],
  });
  const error = (!all.length && sectionsError) || (!mine.data && mine.error);
  return (
    <>
      <PageHeader title={t('nav.marks')} help={t('help.marks')} />
      <MarksTabs value="enter" query={{ sectionId: params.get('sectionId') && section?.id, term: params.get('term') && term }} />
      <LastYearMarks onOpen={() => setParams({ term: 'ANNUAL' }, { replace: true })} />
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
        <TermSelect terms={TERMS} value={term} onChange={(x) => show({ term: x })} />
      </Box>
      {error ? (
        <ErrorState error={error} onRetry={() => (refetch(), mine.isError && mine.refetch())} />
      ) : sectionsLoading || mine.isLoading ? (
        <Loading />
      ) : !subject ? (
        // A teacher who teaches nothing yet: it is not the class that lacks something.
        mySubjects && !sections.length ? (
          <EmptyState icon="classes" title={t('today.noClasses')} text={t('today.noClassesText')} />
        ) : (
          <EmptyState icon="marks" title={t('marks.noSubjects')} />
        )
      ) : (
        <Query q={q}>
          {({ data }) => (
            <MarksSheet
              key={`${subject}-${term}`}
              data={data}
              term={term}
              name={`marks.${subject}.${term}`}
              readOnly={readOnly || !can(access, 'marks.write')}
              onSave={(entries) => run(() => save.mutateAsync(entries))}
            />
          )}
        </Query>
      )}
    </>
  );
}
