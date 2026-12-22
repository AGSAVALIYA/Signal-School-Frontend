import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Alert, Avatar, Box, Button, Chip, InputAdornment, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useIcons } from '../../theme/LookContext';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { api } from '../../api/client';
import { invalidate } from '../../api/queryClient';
import { session } from '../../api/session';
import { PageHeader, Query } from '../../shared/components/ui';
import { useNotify } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { fmtTime, initials, isDayOff, todayISO } from '../../shared/utils/format';
import { enqueue, findQueued, forget, useQueue } from './offlineQueue';
import { sheetDraft } from './sheetDraft';
import { can } from '../../shared/utils/permissions';
import ClassNoteDialog from '../diary/ClassNoteDialog';

const TONE = { P: 'success', A: 'error', L: 'warning', LATE: 'info' };
const CHOICES = ['P', 'A', 'L'];

// One row per child: every status is one tap away (no hidden "tap to cycle").
// Memoised: a tap re-renders only that child's row, not the whole class (matters on cheap phones).
const Row = memo(function Row({ row, status, onChange, disabled }) {
  const { t } = useTranslation();
  const choices = status === 'LATE' ? [...CHOICES, 'LATE'] : CHOICES;
  return (
    <Box
      sx={(th) => ({
        display: 'flex',
        gap: { xs: 1, sm: 1.5 },
        alignItems: 'center',
        px: { xs: 1, sm: 1.5 },
        py: 1,
        borderBottom: 1,
        borderColor: 'divider',
        minHeight: 64,
        // Absent and leave rows stand out, so a teacher can check the list at a glance before saving.
        bgcolor: status === 'A' ? alpha(th.palette.error.main, 0.07) : status === 'L' ? alpha(th.palette.warning.main, 0.07) : 'transparent',
        '&:last-of-type': { borderBottom: 0 },
      })}
    >
      <Typography sx={{ width: 24, flexShrink: 0, color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>{row.rollNumber ?? ''}</Typography>
      <Avatar
        src={row.thumbUrl || undefined}
        alt=""
        slotProps={{ img: { loading: 'lazy' } }}
        sx={{ width: 36, height: 36, fontSize: '0.9rem', display: { xs: 'none', sm: 'flex' } }}
      >
        {initials(row.name)}
      </Avatar>
      <Typography id={`name-${row.studentId}`} sx={{ flex: 1, minWidth: 0, fontSize: '1.05rem', overflowWrap: 'anywhere' }}>
        {row.name}
      </Typography>
      <ToggleButtonGroup
        exclusive
        value={status}
        disabled={disabled}
        onChange={(_, v) => v && onChange(row.studentId, v)}
        aria-labelledby={`name-${row.studentId}`}
        sx={{ flexShrink: 0 }}
      >
        {choices.map((c) => (
          <ToggleButton
            key={c}
            value={c}
            aria-label={`${row.name}: ${t(`attendance.status.${c}`)}`}
            sx={{
              minWidth: { xs: 44, md: 88 },
              minHeight: 44,
              px: 1,
              fontWeight: 700,
              fontSize: '1rem',
              '&.Mui-selected, &.Mui-selected:hover': { bgcolor: `${TONE[c]}.main`, color: `${TONE[c]}.contrastText` },
            }}
          >
            {t(`attendance.short.${c}`)}
            <Box component="span" sx={{ display: { xs: 'none', md: 'inline' }, ml: 0.5, fontWeight: 600 }}>
              {t(`attendance.status.${c}`)}
            </Box>
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
});

function DayNote({ holiday }) {
  const { t } = useTranslation();
  if (!holiday) return null;
  const text =
    holiday.type === 'weekly_off' ? t('attendance.weeklyOff') : t(isDayOff(holiday) ? 'attendance.dayOff' : 'attendance.eventDay', { name: holiday.name });
  return <Alert severity="info">{text}</Alert>;
}

function Sheet({ sheet, sectionId, date }) {
  const { t } = useTranslation();
  const I = useIcons();
  const notify = useNotify();
  const qc = useQueryClient();
  const { role } = useAuth();
  const { items } = useQueue();
  // Saved on this phone, waiting for internet: these marks are newer than what the server knows.
  const queued = findQueued(items, { sectionId, date });
  // Only what the teacher tapped since the last save. It lies over the saved marks, so a refetch in the background
  // never undoes a tap, and it survives a phone that drops the page from memory.
  const [edits, setEdits] = useState(() => (sheet.editable && sheetDraft.get({ sectionId, date })) || {});
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [noting, setNoting] = useState(false);
  useEffect(() => sheetDraft.set({ sectionId, date }, Object.keys(edits).length ? edits : null), [edits, sectionId, date]);

  // Everyone starts Present; saved marks win.
  const saved = useMemo(() => {
    const waiting = Object.fromEntries((queued?.rows || []).map((r) => [r.studentId, r.status]));
    return Object.fromEntries(sheet.rows.map((r) => [r.studentId, waiting[r.studentId] || r.status || 'P']));
  }, [sheet, queued]);
  const marks = useMemo(() => Object.fromEntries(sheet.rows.map((r) => [r.studentId, edits[r.studentId] || saved[r.studentId]])), [sheet, saved, edits]);
  const mark = useCallback((studentId, v) => setEdits((e) => ({ ...e, [studentId]: v })), []);
  const counts = useMemo(() => {
    const c = { P: 0, A: 0, L: 0, LATE: 0 };
    Object.values(marks).forEach((s) => (c[s] += 1));
    return c;
  }, [marks]);
  const rows = sheet.rows.filter((r) => !search || r.name.toLowerCase().includes(search.trim().toLowerCase()));
  const savedAt = sheet.session?.submittedAt || null;
  const taken = Boolean(savedAt || queued);
  const unsaved = sheet.editable && Object.keys(edits).length > 0 && (!taken || sheet.rows.some((r) => marks[r.studentId] !== saved[r.studentId]));
  useUnsaved(unsaved && !saving);

  const save = async () => {
    const payload = { rows: sheet.rows.map((r) => ({ studentId: r.studentId, status: marks[r.studentId] })) };
    // Marks tapped while the save was on its way stay unsaved.
    const done = () => setEdits((e) => Object.fromEntries(Object.entries(e).filter(([id, v]) => v !== marks[id])));
    setSaving(true);
    try {
      // On a bad connection it is better to keep the sheet on the phone than to let the teacher wait.
      const { data } = await api.put(`/attendance/sections/${sectionId}/${date}`, payload, { timeout: 12000 });
      qc.setQueryData([`/attendance/sections/${sectionId}/${date}`, null, session.get().schoolId ?? null, session.get().yearId ?? null], { data });
      done();
      await forget({ sectionId, date });
      // Also refreshes the copy of this sheet that is kept for offline use.
      invalidate(['/today', '/attendance', '/dashboard']);
      notify.success(t('attendance.savedSummary', { present: counts.P + counts.LATE, absent: counts.A }));
      navigator.vibrate?.(80);
    } catch (err) {
      if (err.code !== 'NETWORK') return notify.error(err);
      try {
        await enqueue({ sectionId: Number(sectionId), sectionName: sheet.section.name, date, clientMarkedAt: new Date().toISOString(), ...payload });
        done();
      } catch {
        notify.error(t('attendance.queueFailed'));
      }
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Stack sx={{ gap: 2 }}>
      <DayNote holiday={sheet.holiday} />
      {!sheet.editable && <Alert severity="warning">{t(`errors.${sheet.lockReason}`)}</Alert>}
      {queued && !unsaved && <Alert severity="warning">{t('attendance.offlineQueued')}</Alert>}
      {savedAt && !unsaved && !queued && (
        <Alert severity="success">
          {t('attendance.savedAt', { time: fmtTime(savedAt) })}
          {/* Next step after attendance: one note for every child who was not absent. */}
          {can(role, 'diary.write') && sheet.editable && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="body2" sx={{ mb: 1 }}>
                {t('attendance.classNoteHint')}
              </Typography>
              <Button
                variant="outlined"
                color="success"
                size="small"
                startIcon={<I.note />}
                onClick={() => setNoting(true)}
                sx={{ bgcolor: 'background.paper', '&:hover': { bgcolor: 'background.paper' } }}
              >
                {t('attendance.writeClassNote')}
              </Button>
            </Box>
          )}
        </Alert>
      )}
      {noting && <ClassNoteDialog section={sheet.section} date={date} onClose={() => setNoting(false)} />}
      {unsaved && taken && <Alert severity="info">{t('attendance.unsaved')}</Alert>}
      {!taken && sheet.editable && sheet.rows.length > 0 && <Alert severity="info">{t('help.attendance')}</Alert>}

      <Paper
        sx={{ position: 'sticky', top: { xs: 64, sm: 76 }, zIndex: 4, p: 1.25, display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}
        variant="outlined"
        aria-live="polite"
      >
        {['P', 'A', 'L'].map((c) => (
          <Chip
            key={c}
            color={TONE[c]}
            variant={counts[c] ? 'filled' : 'outlined'}
            label={`${t(`attendance.status.${c}`)}: ${counts[c] + (c === 'P' ? counts.LATE : 0)}`}
          />
        ))}
        <Box sx={{ flex: 1 }} />
        {sheet.editable && sheet.rows.length > 0 && (
          <Button variant="outlined" size="small" onClick={() => setEdits(Object.fromEntries(sheet.rows.map((r) => [r.studentId, 'P'])))}>
            {t('attendance.allPresent')}
          </Button>
        )}
      </Paper>
      {sheet.rows.length > 10 && (
        <TextField
          type="search"
          placeholder={t('attendance.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          slotProps={{
            htmlInput: { 'aria-label': t('attendance.search') },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <I.search />
                </InputAdornment>
              ),
            },
          }}
        />
      )}
      <Paper variant="outlined">
        {rows.length ? (
          rows.map((r) => <Row key={r.studentId} row={r} status={marks[r.studentId]} disabled={!sheet.editable} onChange={mark} />)
        ) : (
          <Typography sx={{ color: 'text.secondary', p: 3 }}>{t(sheet.rows.length ? 'attendance.noMatch' : 'attendance.noStudents')}</Typography>
        )}
      </Paper>
      {sheet.editable && sheet.rows.length > 0 && (
        <Box sx={{ position: 'sticky', bottom: { xs: 'calc(80px + env(safe-area-inset-bottom, 0px))', md: 16 }, zIndex: 5 }}>
          <Button
            fullWidth
            size="large"
            variant="contained"
            startIcon={taken && !unsaved ? <I.done /> : <I.save />}
            onClick={save}
            disabled={saving || (taken && !unsaved)}
            sx={{ minHeight: 56, fontSize: '1.1rem', boxShadow: 4, '&.Mui-disabled': { bgcolor: 'background.paper', color: 'text.secondary', opacity: 1 } }}
          >
            {saving ? t('common.saving') : taken && !unsaved ? t('common.saved') : t('attendance.save')}
          </Button>
        </Box>
      )}
    </Stack>
  );
}

export default function TakeAttendancePage() {
  const { t } = useTranslation();
  const { sectionId } = useParams();
  const [params, setParams] = useSearchParams();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date')) ? params.get('date') : todayISO();
  const q = useGet(`/attendance/sections/${sectionId}/${date}`);
  return (
    <Box sx={{ maxWidth: 720, mx: 'auto' }}>
      <PageHeader title={q.data ? t('attendance.title', { name: q.data.data.section.name }) : t('nav.attendance')} back />
      <TextField
        type="date"
        label={t('common.date')}
        value={date}
        onChange={(e) => e.target.value && setParams({ date: e.target.value }, { replace: true })}
        sx={{ mb: 2, maxWidth: 220 }}
        slotProps={{ htmlInput: { max: todayISO() }, inputLabel: { shrink: true } }}
      />
      <Query q={q}>{({ data }) => <Sheet key={`${sectionId}/${date}`} sheet={data} sectionId={sectionId} date={date} />}</Query>
    </Box>
  );
}
