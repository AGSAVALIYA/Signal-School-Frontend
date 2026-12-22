import { useState } from 'react';
import { useParams } from 'react-router';
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { can, isStaff } from '../../shared/utils/permissions';
import { EmptyState, PageHeader, ProgressBar, Query } from '../../shared/components/ui';
import { useAction } from '../../shared/hooks/useNotify';
import { fmtDate, todayISO } from '../../shared/utils/format';
import SyllabusEditor from './SyllabusEditor';
import { useIcons } from '../../theme/LookContext';

function TopicRow({ topic, canTick, busy, onTick, onUntick, me, staff }) {
  const { t } = useTranslation();
  const I = useIcons();
  const done = topic.completion;
  return (
    <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap', py: 1, borderBottom: 1, borderColor: 'divider' }}>
      {done ? <I.done color="success" /> : <I.todo color="disabled" />}
      <Box sx={{ flex: 1, minWidth: 160 }}>
        <Typography>{topic.content}</Typography>
        {done && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('syllabus.taughtOnBy', { date: fmtDate(done.completedOn), name: done.teacher?.name || '–' })}
          </Typography>
        )}
      </Box>
      {canTick &&
        (done ? (
          (staff || done.completedBy === me.id) && (
            <Button size="small" onClick={onUntick} disabled={busy}>
              {t('syllabus.markNotTaught')}
            </Button>
          )
        ) : (
          <Button size="small" variant="contained" onClick={onTick} disabled={busy}>
            {busy ? t('common.saving') : t('syllabus.markTaught')}
          </Button>
        ))}
    </Stack>
  );
}

const countDone = (chapter) => chapter.Topics.filter((x) => x.completion).length;

export default function SubjectSyllabusPage() {
  const { t } = useTranslation();
  const I = useIcons();
  const { id } = useParams();
  const { me, role } = useAuth();
  const { readOnly } = useYear();
  const staff = isStaff(role);
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(todayISO());
  const [teacherId, setTeacherId] = useState('');
  const run = useAction();
  const q = useGet(`/syllabus/subjects/${id}`);
  const teachers = useGet(staff ? '/users' : null, { role: 'teacher', status: 'active' });
  const inv = ['/syllabus', '/today', '/dashboard'];
  const save = useSend((body) => api.put(`/syllabus/subjects/${id}`, body), { invalidate: inv });
  // An emptied date box means today, as on the server.
  const tick = useSend((topicId) => api.post(`/syllabus/topics/${topicId}/complete`, { date: date || undefined, ...(teacherId ? { teacherId } : {}) }), {
    invalidate: inv,
  });
  const untick = useSend((topicId) => api.delete(`/syllabus/topics/${topicId}/complete`), { invalidate: inv });
  // A teacher ticks topics of their own subjects, or of every subject of the class they are class teacher of.
  const subject = q.data?.data.subject;
  const mine = useGet(role === 'teacher' && subject ? '/assignments' : null, { userId: me.id, classSectionId: subject?.classSectionId });
  const teachesIt = staff || (mine.data?.data ?? []).some((a) => a.role === 'class_teacher' || a.subjectId === subject?.id);
  const mayTick = can(role, 'syllabus.complete') && !readOnly;
  const canTick = mayTick && teachesIt;
  const busyWith = (m, topicId) => m.isPending && m.variables === topicId;

  // Open at the chapter being taught now; finished and later chapters stay folded.
  const nextChapter = q.data?.data.chapters.find((c) => countDone(c) < c.Topics.length);

  return (
    <Query q={q}>
      {({ data }) => (
        <>
          <PageHeader
            back
            title={`${data.subject.name} · ${data.subject.ClassSection?.name || ''}`}
            subtitle={t('syllabus.progressText', data.progress)}
            actions={
              can(role, 'syllabus.edit') &&
              !readOnly &&
              !editing && (
                <Button startIcon={<I.edit />} variant="outlined" onClick={() => setEditing(true)}>
                  {t('syllabus.edit')}
                </Button>
              )
            }
          />
          <Box sx={{ mb: 2 }}>
            <ProgressBar percent={data.progress.percent} />
          </Box>
          {editing ? (
            <SyllabusEditor
              chapters={data.chapters}
              saving={save.isPending}
              onCancel={() => setEditing(false)}
              onSave={async (body) => (await run(() => save.mutateAsync(body), t('common.saved'))) && setEditing(false)}
            />
          ) : data.chapters.length ? (
            <>
              {mayTick && !teachesIt && mine.data && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  {t('syllabus.notMine')}
                </Alert>
              )}
              {canTick && (
                <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap', mb: 2 }}>
                  <TextField
                    type="date"
                    label={t('syllabus.taughtOn')}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    onBlur={() => !date && setDate(todayISO())}
                    sx={{ maxWidth: 200 }}
                    slotProps={{ htmlInput: { max: todayISO() }, inputLabel: { shrink: true } }}
                  />
                  {staff && (
                    <TextField
                      select
                      label={t('syllabus.teacher')}
                      value={teacherId}
                      onChange={(e) => setTeacherId(e.target.value)}
                      sx={{ maxWidth: 240 }}
                      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
                    >
                      <MenuItem value="">{t('syllabus.me')}</MenuItem>
                      {(teachers.data?.data || []).map((u) => (
                        <MenuItem key={u.id} value={u.id}>
                          {u.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                </Stack>
              )}
              {data.chapters.map((c) => {
                const done = countDone(c);
                return (
                  <Accordion key={c.id} defaultExpanded={c.id === nextChapter?.id} disableGutters>
                    <AccordionSummary expandIcon={<I.expand />}>
                      <Typography sx={{ fontWeight: 700, flex: 1 }}>{c.name}</Typography>
                      {c.Topics.length > 0 && done === c.Topics.length && <I.done color="success" sx={{ mr: 0.5 }} />}
                      <Typography sx={{ color: 'text.secondary', mr: 1, fontVariantNumeric: 'tabular-nums' }}>
                        {done}/{c.Topics.length}
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      {c.Topics.map((x) => (
                        <TopicRow
                          key={x.id}
                          topic={x}
                          me={me}
                          staff={staff}
                          canTick={canTick}
                          busy={busyWith(tick, x.id) || busyWith(untick, x.id)}
                          onTick={() => run(() => tick.mutateAsync(x.id))}
                          onUntick={() => run(() => untick.mutateAsync(x.id))}
                        />
                      ))}
                    </AccordionDetails>
                  </Accordion>
                );
              })}
            </>
          ) : (
            <EmptyState
              icon="syllabus"
              title={t('syllabus.empty')}
              action={
                can(role, 'syllabus.edit') &&
                !readOnly && (
                  <Button variant="contained" onClick={() => setEditing(true)}>
                    {t('syllabus.addChapter')}
                  </Button>
                )
              }
            />
          )}
        </>
      )}
    </Query>
  );
}
