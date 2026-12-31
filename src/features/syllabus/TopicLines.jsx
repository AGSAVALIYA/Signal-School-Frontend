import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { IconButton } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { Blocks } from '../../shared/components/pieces';
import { fmtDate } from '../../shared/utils/format';
import { isStaff } from '../../shared/utils/permissions';
import { I } from '../../theme/icons';
import { layer } from '../../theme/theme';
import TaughtDialog from '../work/TaughtDialog';
import WorkDialog from '../work/WorkDialog';

// What a tap on a topic does. Open: the window in which it is marked as done, with its photos (features/work). Done: what shows it. `mayTick`:
// this person teaches here, in a year that can be changed; the others only look.
export function useTicks(mayTick) {
  const { me, role } = useAuth();
  const [asked, setAsked] = useState(null); // { content, items, chosen }
  const isDone = (x) => Boolean(x.completedOn);
  const mine = (x) => mayTick && x.mine;
  // Teachers take back their own ticks only.
  const mayChange = (x) => mine(x) && (isStaff(role) || x.completedBy === me.id);
  const opens = (items) => items.some((x) => (isDone(x) ? x.workId || mayChange(x) : mine(x)));
  // `one`: the small button of one class; the others can still be added in the window.
  const open = (line, one) => {
    const items = one ? [one] : line.items;
    const left = line.items.filter((x) => mine(x) && !isDone(x));
    const chosen = items.filter((x) => left.includes(x));
    setAsked({ content: line.content, ...(chosen.length ? { items: left, chosen } : { items: items.filter(isDone) }) });
  };
  const close = () => setAsked(null);
  const dialog = !asked ? null : asked.chosen ? <TaughtDialog {...asked} onClose={close} /> : <WorkDialog {...asked} mayChange={mayChange} onClose={close} />;
  return { isDone, opens, open, dialog };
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
//   line: { key, content, items: [{ id, sectionName, mine, completedOn, completedBy, teacherName, workId, photos }] }
function TopicLine({ line, ticks, find, page }) {
  const { t } = useTranslation();
  const { items } = line;
  const done = items.filter(ticks.isDone);
  const all = done.length === items.length;
  const state = all ? 'all' : done.length ? 'some' : undefined;
  const Icon = all ? I.done : I.todo;
  const last = [...done].sort((a, b) => (a.completedOn < b.completedOn ? 1 : -1))[0];
  const can = ticks.opens(items);
  const text = (
    <>
      <Icon />
      <span>
        {line.content}
        {last && (
          <small>
            {t('syllabus.taughtOnBy', { date: fmtDate(last.completedOn), name: last.teacherName || '–' })}
            {', '}
            {last.photos ? t('work.photos', { count: last.photos }) : t('work.noPhoto')}
          </small>
        )}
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
            onClick={() => ticks.open(line)}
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
            const Tag = ticks.opens([x]) ? 'button' : 'span';
            return (
              <Tag
                key={x.id}
                data-done={on || undefined}
                {...(Tag === 'button' && {
                  type: 'button',
                  role: 'checkbox',
                  'aria-checked': on,
                  'aria-label': `${line.content}, ${x.sectionName}`,
                  onClick: () => ticks.open(line, x),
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

// `ticks`: those of useTicks(), whose `dialog` the page shows once.
export default function TopicLines({ lines, ticks, pageOf }) {
  return (
    <Blocks>
      {lines.map((line) => (
        <TopicLine key={line.key} line={line} ticks={ticks} page={pageOf?.(line)} find={line.items.length === 1 ? `topic-${line.items[0].id}` : undefined} />
      ))}
    </Blocks>
  );
}
