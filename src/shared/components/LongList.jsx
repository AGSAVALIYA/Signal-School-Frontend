import { alpha, styled } from '@mui/material/styles';
import { SPRING } from '../motion/springs';
import { layer } from '../../theme/theme';
import { initials } from '../utils/format';
import { statusColours } from '../utils/statusColours';

// The rows of every list: white blocks with a small gap between them, together one rounded shape. Also the lists that
// teachers open many times a day are made of it (a class's attendance sheet, the children, the subjects). The rows are plain
// elements that this one component styles: a phone builds a list of 50 several times faster than with MUI components in
// every row. For a few rows use <Row> (pieces.jsx), for long lists write the elements out and give the rows `t` as a prop:
// useTranslation in every row costs as much as the row itself.
//   <LongList><a className="row"><Face …/><span className="main"><b>Name</b><small>Details</small></span></a></LongList>
export const ROUND = 24; // the corners of a whole list
export const INNER = 6; // the corners between its rows
export const GAP = 3;
// "Easier to read": one line around the whole shape and one between its pieces. (A line around every piece would be cut off
// at the round corners.)
export const outlined = ({ md }, piece) =>
  md.strong && { gap: 1, border: `1px solid ${md.outline}`, backgroundColor: md.outline, [piece]: { border: 0, borderRadius: 0 } };

const LongList = styled('div')(({ theme: th }) => {
  const { palette: p, typography: ty, md } = th;
  const status = (s) => {
    const c = statusColours(th, s);
    return { backgroundColor: c.bg, color: c.text };
  };
  return {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: GAP,
    // Clips its rows, so that only the outer corners are round, whatever stands first and last.
    borderRadius: ROUND,
    overflow: 'clip',
    ...outlined(th, '& > *'),
    '& .row': {
      ...ty.body1,
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      width: '100%',
      padding: '10px 16px',
      minHeight: 60,
      boxSizing: 'border-box',
      color: p.text.primary,
      textAlign: 'start',
      textDecoration: 'none',
      border: 0,
      borderRadius: md.strong ? 0 : INNER,
      backgroundColor: md.surface,
      '--field': md.surfaceHigh,
    },
    // A person whose details may be long: they get the whole width under the name and the buttons beside it.
    '& .row.person': { display: 'grid', gridTemplateColumns: '44px minmax(0, 1fr) auto', rowGap: 0 },
    '& .person .face': { gridRow: '1 / span 2', alignSelf: 'start' },
    '& .person .name': { padding: '2px 0', fontWeight: 600, color: 'inherit', textDecoration: 'none', overflowWrap: 'anywhere' },
    '& .person .name.wide': { gridColumn: '2 / -1' },
    '& .person a.name:hover': { textDecoration: 'underline' },
    '& .person small': { gridColumn: '2 / -1', lineHeight: 1.35, overflowWrap: 'anywhere' },
    '& .person .acts': { display: 'flex', gap: 4 },
    // The row one points at is tinted and gets rounder, like the open one of a menu.
    '& a.row, & button.row': {
      ...layer,
      position: 'relative',
      '--layer': md.primary,
      cursor: 'pointer',
      WebkitTapHighlightColor: 'transparent',
      transition: `border-radius ${SPRING.corner}`,
      '@media (hover: hover)': {
        ...layer['@media (hover: hover)'],
        '&:hover': { borderRadius: md.strong ? 0 : ROUND - 4 },
        '&:hover .go': { transform: 'translateX(4px)' },
      },
      '&:active': { borderRadius: md.strong ? 0 : ROUND - 4 },
      '& .go': { transition: `transform ${SPRING.fast}` },
      '&:active .go': { transform: 'translateX(4px)' },
      '&:focus-visible': { outline: `3px solid ${p.primary.main}`, outlineOffset: -3 },
    },
    // What still has to be done.
    '& .row.wait': { backgroundColor: p.warning.light, '--layer': p.warning.dark },
    '& .wait small': { color: p.warning.dark, fontWeight: 600 },
    '& .wait .go, & .wait .icon': { color: p.warning.dark },
    '& .wait .icon': { backgroundColor: alpha(p.warning.main, 0.14) },
    // The picture at the start of a row stands on a wavy cookie in the school's colour.
    '& .icon': {
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      width: 44,
      height: 44,
      clipPath: 'var(--cookie)',
      backgroundColor: md.primaryContainer,
      color: md.onPrimaryContainer,
      '& svg': { fontSize: 23 },
    },
    '& .go': { display: 'grid', color: p.text.secondary, marginInlineEnd: -8 },
    '& .main': { flex: 1, minWidth: 0, overflowWrap: 'anywhere' },
    '& .main b': { display: 'block', fontWeight: 600 },
    '& small': { ...ty.body2, fontSize: '0.92rem', color: p.text.secondary },
    '& .main small': { display: 'block' },
    '& .end': { flexShrink: 0, textAlign: 'end', fontVariantNumeric: 'tabular-nums' },
    '& .face': {
      position: 'relative',
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      width: 44,
      height: 44,
      borderRadius: '50%',
      overflow: 'hidden',
      backgroundColor: md.primaryContainer,
      color: md.onPrimaryContainer,
      fontWeight: 700,
      '& img': { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' },
    },
    // A child's day in one word; what is not the normal case stands out.
    '& .day': { flexShrink: 0, fontSize: '0.92rem', fontWeight: 600, color: p.text.secondary },
    '& .day[data-status=P]': { color: p.success.main },
    '& .day[data-status=A], & .day[data-status=L], & .day[data-status=LATE]': { padding: '3px 10px', borderRadius: 12 },
    ...Object.fromEntries(
      Object.entries({ A: 'error', L: 'warning', LATE: 'info' }).map(([k, c]) => [
        `& .day[data-status=${k}]`,
        { backgroundColor: p[c].light, color: p[c].dark },
      ]),
    ),
    // One choice out of a few, side by side (P / A / L), joined like <Segments>: round only at the two outer ends.
    '& .picks': { display: 'flex', flexShrink: 0, gap: GAP, borderRadius: 22, overflow: 'clip', ...outlined(th, '& > *') },
    '& .pick': {
      minWidth: 46,
      minHeight: 44,
      padding: '0 8px',
      border: 0,
      borderRadius: 8,
      backgroundColor: md.strong ? '#fff' : md.surfaceHigh,
      color: p.text.secondary,
      font: 'inherit',
      fontWeight: 700,
      cursor: 'pointer',
      userSelect: 'none',
      touchAction: 'manipulation',
      WebkitTapHighlightColor: 'transparent',
      '&:focus-visible': { outline: `3px solid ${p.primary.main}`, outlineOffset: -3 },
      '&:disabled': { cursor: 'default', opacity: 0.7 },
      ...Object.fromEntries(['P', 'A', 'L', 'LATE'].map((s) => [`&[aria-pressed=true][data-status=${s}]`, { ...status(s), opacity: 1 }])),
      '& i': { fontStyle: 'normal' },
      '& span': { display: 'none', marginInlineStart: 4, fontWeight: 600 },
      [th.breakpoints.up('md')]: { minWidth: 88, '& i': { display: 'none' }, '& span': { display: 'inline', margin: 0 } },
    },
  };
});
export default LongList;

// A child's photo, or the first letters of the name (also when the photo does not load).
export const Face = ({ name, src }) => (
  <span className="face" aria-hidden>
    {initials(name)}
    {src && <img src={src} alt="" loading="lazy" onError={(e) => (e.currentTarget.hidden = true)} />}
  </span>
);
