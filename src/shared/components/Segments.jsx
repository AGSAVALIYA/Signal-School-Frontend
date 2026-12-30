import { useLayoutEffect, useRef } from 'react';
import { styled } from '@mui/material/styles';
import { place, still } from '../motion/motion';
import { spring } from '../motion/springs';
import { I } from '../../theme/icons';
import { blend, layer } from '../../theme/theme';

// One of a few, side by side: the tabs of a page, or a small choice in a form. Separate pieces of one group: round where the
// group ends, nearly square where two of them meet. The chosen piece is filled and keeps the shape of its place.
const Pill = styled('div')(({ theme: th }) => ({
  display: 'flex',
  gap: 3,
  borderRadius: 25,
  overflowX: 'auto',
  scrollbarWidth: 'none',
  isolation: 'isolate',
  ...(th.md.strong && { boxShadow: `0 0 0 2px ${th.md.outline}` }),
  '&::-webkit-scrollbar': { display: 'none' },
  [th.breakpoints.up('md')]: { width: 'fit-content', minWidth: 'min(100%, 460px)' },
  '& button': {
    ...layer,
    position: 'relative',
    flex: '1 1 auto',
    minWidth: 'min-content',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 50,
    padding: '6px 14px',
    border: 0,
    borderRadius: 10,
    font: 'inherit',
    fontWeight: 600,
    lineHeight: 1.2,
    color: th.md.onSurface,
    backgroundColor: th.md.strong ? th.md.surface : blend(th.md.surfaceHigh, th.md.primary, 0.05),
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    '& svg': { fontSize: 21 },
    '&:first-of-type': { borderTopLeftRadius: 25, borderBottomLeftRadius: 25 },
    '&:last-of-type': { borderTopRightRadius: 25, borderBottomRightRadius: 25 },
    '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: -5 },
  },
  '& button[data-on]': { color: th.md.onPrimary, '&:focus-visible': { outlineColor: '#fff' } },
  '& button > :not(.mark)': { zIndex: 1 },
  // The coloured part belongs to the chosen one and slides there from the one before.
  '& .mark': { position: 'absolute', inset: 0, borderRadius: 'inherit', backgroundColor: th.md.primary, transformOrigin: '0 0' },
  // Four or more with pictures on a phone: the picture above a smaller word, so that all of them are in sight.
  '&[data-many]': {
    [th.breakpoints.down('sm')]: { '& button': { flexDirection: 'column', gap: 2, minHeight: 60, padding: '6px 5px', fontSize: '0.84rem' } },
  },
}));

// items: [{ value, label, icon?, sample? }]. kind: 'tabs' changes what is shown below, 'choice' answers a question.
// `again`: a tap on the chosen one is reported too.
export default function Segments({ items, value, onChange, kind = 'tabs', again = false, sx, ...rest }) {
  const pill = useRef(null);
  const last = useRef(null);
  useLayoutEffect(() => {
    const mark = pill.current?.querySelector('.mark');
    if (!mark) return;
    const from = last.current;
    const button = mark.parentElement;
    const to = { left: button.offsetLeft, top: 0, width: button.offsetWidth, height: button.offsetHeight };
    last.current = { ...to, value };
    if (from && from.value !== value && !still()) mark.animate([{ transform: place(from, to) }, { transform: 'none' }], spring('fast'));
    // With large letters the pill can be wider than the screen.
    if (pill.current.scrollWidth > pill.current.clientWidth) pill.current.scrollLeft = to.left - (pill.current.clientWidth - to.width) / 2;
  }, [value]);

  const keys = (e) => {
    const at = items.findIndex((x) => x.value === value);
    const before = at < 0 ? -1 : at - 1;
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: before, ArrowUp: before, Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = (to + items.length) % items.length;
    onChange(items[i].value);
    pill.current.querySelectorAll('button')[i].focus();
  };
  const tabs = kind === 'tabs';
  return (
    <Pill
      ref={pill}
      role={tabs ? 'tablist' : 'radiogroup'}
      data-many={(items.length > 3 && Boolean(items[0].icon)) || undefined}
      onKeyDown={keys}
      sx={sx}
      {...rest}
    >
      {items.map((x) => {
        const on = x.value === value;
        const Icon = x.icon && I[x.icon];
        return (
          <button
            key={x.value}
            type="button"
            lang={x.lang}
            role={tabs ? 'tab' : 'radio'}
            {...{ [tabs ? 'aria-selected' : 'aria-checked']: on }}
            data-on={on || undefined}
            tabIndex={on || (!items.some((y) => y.value === value) && x === items[0]) ? 0 : -1}
            onClick={() => (again || !on) && onChange(x.value)}
          >
            {on && <i className="mark" />}
            {Icon && <Icon />}
            {x.sample}
            <span>{x.label}</span>
          </button>
        );
      })}
    </Pill>
  );
}
