import { useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { IconButton, MenuItem, Stack, TextField } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useGet, useSend } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { Blocks } from '../../shared/components/pieces';
import { useAction } from '../../shared/hooks/useNotify';
import { fmtDate, todayISO } from '../../shared/utils/format';
import { isStaff } from '../../shared/utils/permissions';
import { I } from '../../theme/icons';
import { layer } from '../../theme/theme';

// Ticks show at once and are sent one after the other, so that a teacher can tap down the list also on slow internet. When
// one cannot be saved it goes back, with the reason.
export function useTicks({ date, teacherId }) {
  const { me, role } = useAuth();
  const run = useAction();
  const [want, setWant] = useState({}); // topic id → what the last tap said, until the server's answer is on screen
  const before = useRef(Promise.resolve());
  const send = useSend(
    ({ taught, topicIds }) =>
      // An emptied date box means today, as on the server.
      api.post(taught ? '/syllabus/taught' : '/syllabus/not-taught', {
        topicIds,
        ...(taught && { date: date || undefined, teacherId: teacherId || undefined }),
      }),
    { invalidate: ['/syllabus', '/today', '/dashboard'] },
  );
  const isDone = (x) => want[x.id] ?? Boolean(x.completedOn);
  // Teachers take back their own ticks only.
  const mayChange = (x) => x.mine && (!isDone(x) || isStaff(role) || x.id in want || x.completedBy === me.id);
  const set = (items, taught) => {
    const topicIds = items.filter((x) => mayChange(x) && isDone(x) !== taught).map((x) => x.id);
    if (!topicIds.length) return;
    setWant((w) => ({ ...w, ...Object.fromEntries(topicIds.map((id) => [id, taught])) }));
    before.current = before.current.then(async () => {
      await run(() => send.mutateAsync({ taught, topicIds }));
      setWant((w) => Object.fromEntries(Object.entries(w).filter(([id, v]) => !topicIds.includes(Number(id)) || v !== taught)));
    });
  };
  return { isDone, mayChange, set };
}

// When it was taught, and by whom: today and oneself unless somebody says otherwise.
export function TaughtFields({ value, onChange }) {
  const { t } = useTranslation();
  const { role } = useAuth();
  const staff = isStaff(role);
  const teachers = useGet(staff ? '/users' : null, { role: 'teacher', status: 'active' });
  return (
    <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap' }}>
      <TextField
        type="date"
        label={t('syllabus.taughtOn')}
        value={value.date}
        onChange={(e) => onChange({ ...value, date: e.target.value })}
        onBlur={() => !value.date && onChange({ ...value, date: todayISO() })}
        sx={{ flex: '1 1 150px', maxWidth: 200 }}
        slotProps={{ htmlInput: { max: todayISO() }, inputLabel: { shrink: true } }}
      />
      {staff && (
        <TextField
          select
          label={t('syllabus.teacher')}
          value={value.teacherId}
          onChange={(e) => onChange({ ...value, teacherId: e.target.value })}
          sx={{ flex: '1 1 150px', maxWidth: 240 }}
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
  );
}

const Line = styled('div')(({ theme: th }) => ({
  backgroundColor: th.md.surface,
  '& .topic': {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    width: '100%',
    minHeight: 60,
    padding: '10px 16px',
    boxSizing: 'border-box',
    border: 0,
    font: 'inherit',
    lineHeight: 1.35,
    textAlign: 'start',
    color: 'inherit',
    background: 'none',
    overflowWrap: 'anywhere',
  },
  '& .first': { display: 'flex', alignItems: 'center' },
  '& .first .topic': { flex: 1, minWidth: 0 },
  // Into the book, at the page about this topic.
  '& .open': { flexShrink: 0, marginInlineEnd: 6, color: th.md.primary },
  '& button.topic': {
    ...layer,
    position: 'relative',
    '--layer': th.md.primary,
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: -3 },
  },
  '& .topic > svg': { flexShrink: 0, fontSize: 30, color: th.palette.text.disabled },
  '& [data-done] > svg': { color: th.palette.success.main },
  '& [data-done=some] > svg': { color: th.palette.warning.main },
  '& small': { display: 'block', color: th.palette.text.secondary, fontSize: '0.92rem' },
  '& .classes': { display: 'flex', flexWrap: 'wrap', gap: 6, padding: '0 16px 12px 60px' },
  '& .classes > *': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    padding: '4px 14px',
    border: 0,
    borderRadius: 20,
    font: 'inherit',
    fontSize: '0.95rem',
    fontWeight: 600,
    color: th.md.onSurface,
    backgroundColor: th.md.surfaceHigh,
    '& svg': { fontSize: 18 },
    '&[data-done]': { backgroundColor: th.palette.success.light, color: th.palette.success.dark },
    ...(th.md.strong && { boxShadow: 'inset 0 0 0 1px currentColor' }),
  },
  '& .classes > button': {
    ...layer,
    position: 'relative',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: 1 },
  },
}));

// One topic. The whole line is the tick; with several classes it is for all of them, and every class has a small one below.
//   line: { key, content, items: [{ id, sectionName, mine, completedOn, completedBy, teacherName }] }
function TopicLine({ line, ticks, find, page }) {
  const { t } = useTranslation();
  const { items } = line;
  const done = items.filter(ticks.isDone);
  const all = done.length === items.length;
  const state = all ? 'all' : done.length ? 'some' : undefined;
  const Icon = all ? I.done : I.todo;
  const last = done.filter((x) => x.completedOn).sort((a, b) => (a.completedOn < b.completedOn ? 1 : -1))[0];
  const can = all ? items.some(ticks.mayChange) : items.some((x) => x.mine);
  const text = (
    <>
      <Icon />
      <span>
        {line.content}
        {last && <small>{t('syllabus.taughtOnBy', { date: fmtDate(last.completedOn), name: last.teacherName || '–' })}</small>}
      </span>
    </>
  );
  return (
    <Line data-find={find}>
      <div className="first">
        {can ? (
          <button
            type="button"
            className="topic"
            role="checkbox"
            aria-checked={all || (done.length ? 'mixed' : false)}
            data-done={state}
            onClick={() => ticks.set(items, !all)}
          >
            {text}
          </button>
        ) : (
          <div className="topic" data-done={state}>
            {text}
          </div>
        )}
        {page && (
          <IconButton className="open" component={RouterLink} to={page} aria-label={t('books.openTopic', { name: line.content })}>
            <I.syllabus />
          </IconButton>
        )}
      </div>
      {items.length > 1 && (
        <div className="classes">
          {items.map((x) => {
            const on = ticks.isDone(x);
            const Tag = ticks.mayChange(x) ? 'button' : 'span';
            return (
              <Tag
                key={x.id}
                data-done={on || undefined}
                {...(Tag === 'button' && {
                  type: 'button',
                  role: 'checkbox',
                  'aria-checked': on,
                  'aria-label': `${line.content}, ${x.sectionName}`,
                  onClick: () => ticks.set([x], !on),
                })}
              >
                {on && <I.tick />}
                {x.sectionName}
              </Tag>
            );
          })}
        </div>
      )}
    </Line>
  );
}

export default function TopicLines({ lines, ticks, pageOf }) {
  return (
    <Blocks>
      {lines.map((line) => (
        <TopicLine key={line.key} line={line} ticks={ticks} page={pageOf?.(line)} find={line.items.length === 1 ? `topic-${line.items[0].id}` : undefined} />
      ))}
    </Blocks>
  );
}
