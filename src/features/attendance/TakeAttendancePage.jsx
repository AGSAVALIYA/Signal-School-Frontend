import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Alert, Box, Button, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useIcons } from '../../theme/LookContext';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { api } from '../../api/client';
import { invalidate } from '../../api/queryClient';
import { session } from '../../api/session';
import { PageHeader, Query } from '../../shared/components/ui';
import LongList, { Face } from '../../shared/components/LongList';
import { Row as Line, Rows, SignalBar } from '../../shared/components/register';
import DatePill from '../../shared/components/DatePill';
import SaveButton from '../../shared/components/SaveButton';
import Count from '../../shared/motion/Count';
import { useNotify } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import useHint from '../../shared/hooks/useHint';
import useJustNow from '../../shared/hooks/useJustNow';
import { fmtTime, isDayOff, todayISO } from '../../shared/utils/format';
import { STATUS_COLOR } from '../../shared/utils/statusColours';
import { enqueue, findQueued, forget, useQueue } from './offlineQueue';
import { sheetDraft } from './sheetDraft';
import { can } from '../../shared/utils/permissions';
import ClassNoteDialog from '../diary/ClassNoteDialog';
import ClassCalendar from './ClassCalendar';
import ForgottenRow from './ForgottenRow';

const CHOICES = ['P', 'A', 'L'];

// One row per child: every status is one tap away (no hidden "tap to cycle").
// Memoised: a tap re-renders only that child's row, not the whole class (matters on cheap phones).
const Row = memo(function Row({ row, status, onChange, disabled, t }) {
  const choices = status === 'LATE' ? [...CHOICES, 'LATE'] : CHOICES;
  const name = `name-${row.studentId}`;
  return (
    <div className="row" data-row={status}>
      <span className="roll">{row.rollNumber ?? ''}</span>
      <Face name={row.name} src={row.thumbUrl} />
      <span className="main" id={name}>
        {row.name}
      </span>
      <span className="picks" role="group" aria-labelledby={name}>
        {choices.map((c) => (
          <button
            key={c}
            type="button"
            className="pick"
            data-status={c}
            aria-pressed={c === status}
            aria-label={`${row.name}: ${t(`attendance.status.${c}`)}`}
            disabled={disabled}
            onClick={() => c !== status && onChange(row.studentId, c)}
          >
            {t(`attendance.short.${c}`)}
            <span>{t(`attendance.status.${c}`)}</span>
          </button>
        ))}
      </span>
    </div>
  );
});

// Absent and leave rows stand out, so a teacher can check the list at a glance before saving.
const rowsSx = (th) => ({
  borderTop: 0,
  '& .row': { py: 0.5, gap: { xs: 1, sm: 1.5 } },
  '& [data-row=A]': { bgcolor: alpha(th.palette.error.main, 0.07) },
  '& [data-row=L]': { bgcolor: alpha(th.palette.warning.main, 0.08) },
  '& .roll': { width: 20, flexShrink: 0, color: 'text.secondary', fontVariantNumeric: 'tabular-nums' },
  '& .face': { display: { xs: 'none', sm: 'grid' }, width: 36, height: 36, fontSize: '0.9rem' },
  '& .main': { fontSize: '1.05rem', lineHeight: 1.3 },
});

function DayNote({ holiday }) {
  const { t } = useTranslation();
  if (!holiday) return null;
  const text =
    holiday.type === 'weekly_off' ? t('attendance.weeklyOff') : t(isDayOff(holiday) ? 'attendance.dayOff' : 'attendance.eventDay', { name: holiday.name });
  return <Alert severity="info">{text}</Alert>;
}

function Sheet({ sheet, sectionId, date, forgotten, hint: [hint, closeHint] }) {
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
  const [just, sayJust] = useJustNow();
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
  const came = counts.P + counts.LATE;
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
      sayJust({ text: t('attendance.savedSummary', { present: came, absent: counts.A }) });
      navigator.vibrate?.(80);
    } catch (err) {
      if (err.code !== 'NETWORK') return notify.error(err);
      try {
        await enqueue({ sectionId: Number(sectionId), sectionName: sheet.section.name, date, clientMarkedAt: new Date().toISOString(), ...payload });
        done();
        sayJust({ text: t('attendance.savedOffline'), tone: 'warning' });
      } catch {
        notify.error(t('attendance.queueFailed'));
      }
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Stack sx={{ gap: 1.5 }}>
      <DayNote holiday={sheet.holiday} />
      {!sheet.editable && <Alert severity="warning">{t(`errors.${sheet.lockReason}`)}</Alert>}
      {queued && !unsaved && <Alert severity="warning">{t('attendance.offlineQueued')}</Alert>}
      {savedAt && !unsaved && !queued && (
        <Alert
          severity="success"
          icon={false}
          sx={{ alignItems: 'center', py: 0.25, '& .MuiAlert-action': { pt: 0 } }}
          // Next step after attendance: one note for every child who was not absent.
          action={
            can(role, 'diary.write') &&
            sheet.editable && (
              <Button color="inherit" size="small" variant="outlined" onClick={() => setNoting(true)} sx={{ whiteSpace: 'nowrap' }}>
                {t('today.classNote')}
              </Button>
            )
          }
        >
          {t(sheet.editable ? 'attendance.savedAt' : 'attendance.savedAtLocked', { time: fmtTime(savedAt) })}
        </Alert>
      )}
      {noting && <ClassNoteDialog section={sheet.section} date={date} onClose={() => setNoting(false)} />}
      {unsaved && taken && <Alert severity="info">{t('attendance.unsaved')}</Alert>}
      {/* After the save, "Saved at …" takes this place, so the list does not jump. */}
      {hint && !taken && sheet.editable && sheet.rows.length > 0 && (
        <Alert severity="info" icon={false} onClose={closeHint} sx={{ py: 0.25 }}>
          {t('help.attendance')}
        </Alert>
      )}
      {/* How many, always in sight while the list scrolls. The traffic light moves with every tap. */}
      <Box
        sx={{
          position: 'sticky',
          top: { xs: 60, sm: 68 },
          zIndex: 4,
          mx: 'calc(-1 * var(--page, 0px))',
          px: 'var(--page, 0px)',
          pt: 0.75,
          pb: 1,
          bgcolor: 'background.default',
          borderBottom: 1,
          borderColor: 'divider',
        }}
        aria-live="polite"
      >
        <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
          {[
            ['P', came],
            ['L', counts.L],
            ['A', counts.A],
          ].map(([c, n]) => (
            <Typography key={c} component="div" sx={{ fontSize: '0.95rem', color: 'text.secondary', whiteSpace: 'nowrap' }}>
              <Box component="span" sx={{ mr: 0.6, fontSize: '1.35rem', fontWeight: 700, color: n ? `${STATUS_COLOR[c]}.main` : 'text.secondary' }}>
                <Count value={n} />
              </Box>
              {t(`attendance.status.${c}`)}
            </Typography>
          ))}
        </Stack>
        <SignalBar present={came} leave={counts.L} absent={counts.A} />
      </Box>
      {sheet.rows.length > 20 && (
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
      {rows.length ? (
        // Pulled up to the numbers: one line between them is enough.
        <LongList sx={[rowsSx, sheet.rows.length <= 20 && { mt: -1.5 }]}>
          {rows.map((r) => (
            <Row key={r.studentId} row={r} status={marks[r.studentId]} disabled={!sheet.editable} onChange={mark} t={t} />
          ))}
        </LongList>
      ) : (
        <Typography sx={{ color: 'text.secondary', py: 3 }}>{t(sheet.rows.length ? 'attendance.noMatch' : 'attendance.noStudents')}</Typography>
      )}
      {sheet.editable && counts.P < sheet.rows.length && (
        <Button onClick={() => setEdits(Object.fromEntries(sheet.rows.map((r) => [r.studentId, 'P'])))} sx={{ alignSelf: 'center' }}>
          {t('attendance.allPresent')}
        </Button>
      )}
      {sheet.editable && sheet.rows.length > 0 && (!taken || unsaved || saving || just) && (
        <Box sx={{ position: 'sticky', bottom: { xs: 'calc(80px + env(safe-area-inset-bottom, 0px))', md: 16 }, zIndex: 5 }}>
          <SaveButton saving={saving} saved={!unsaved && just?.text} tone={just?.tone} startIcon={<I.save />} onClick={save} sx={{ boxShadow: 4 }}>
            {t('attendance.save')}
          </SaveButton>
        </Box>
      )}
      {/* A teacher with one class has no list of classes in between, so the whole month opens from here. */}
      <Rows sx={{ mt: 1 }}>
        {forgotten && <ForgottenRow section={forgotten} skip={date} />}
        <Line to={`/attendance/register?section=${sectionId}`} icon="register" title={t('attendance.registerTitle')} detail={t('attendance.registerText')} />
      </Rows>
    </Stack>
  );
}

// Today, or the last day of a year that is over.
const usualDay = (year) => {
  const today = todayISO();
  if (!year) return today;
  return today > year.endDate ? year.endDate : today < year.startDate ? year.startDate : today;
};

export default function TakeAttendancePage() {
  const { t } = useTranslation();
  const { sectionId } = useParams();
  const { role } = useAuth();
  const { selected } = useYear();
  const [params, setParams] = useSearchParams();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date')) ? params.get('date') : usualDay(selected);
  const [picking, setPicking] = useState(params.has('pick')); // opened to choose one of several forgotten days
  const q = useGet(`/attendance/sections/${sectionId}/${date}`);
  const mine = useGet(can(role, 'attendance.write') ? '/today' : null);
  const hint = useHint('attendance');
  const section = q.data?.data.section;
  return (
    <Box sx={{ maxWidth: 720, mx: 'auto' }}>
      <PageHeader
        title={section?.name || t('nav.attendance')}
        tabTitle={section && t('attendance.title', { name: section.name })}
        back
        aside={<DatePill value={date} onClick={() => setPicking(true)} />}
        help={hint[0] ? undefined : t('help.attendance')}
      />
      <Query q={q}>
        {({ data }) => (
          <Sheet
            key={`${sectionId}/${date}`}
            sheet={data}
            sectionId={sectionId}
            date={date}
            forgotten={mine.data?.data.sections.find((s) => s.id === Number(sectionId))}
            hint={hint}
          />
        )}
      </Query>
      {picking && (
        <ClassCalendar
          section={{ id: Number(sectionId), name: section?.name ?? '' }}
          date={date}
          year={selected}
          onClose={() => setPicking(false)}
          onPick={(d) => {
            setPicking(false);
            if (d !== date || params.has('pick')) setParams({ date: d }, { replace: true });
          }}
        />
      )}
    </Box>
  );
}
