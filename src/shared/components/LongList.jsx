import { alpha, styled } from '@mui/material/styles';
import { initials } from '../utils/format';
import { statusColours } from '../utils/statusColours';

// Rows like the lines of a school register: no boxes, a thin line under each, on a phone from edge to edge. Also the lists
// that teachers open many times a day are made of it (a class's attendance sheet, the children, the subjects). The rows
// are plain elements that this one component styles: a phone builds a list of 50 several times faster than with MUI
// components in every row. For a few rows use <Row> (register.jsx), for long lists write the elements out and give the
// rows `t` as a prop: useTranslation in every row costs as much as the row itself.
//   <LongList><a className="row"><Face …/><span className="main"><b>Name</b><small>Details</small></span></a></LongList>
// `--page` is the space beside the page's text (AppLayout); in a dialog there is none.
const LongList = styled('div')(({ theme: th }) => {
  const { palette: p, typography: ty } = th;
  const bold = th.look?.bold;
  const corner = Math.min(th.look?.radius ?? 8, 12);
  const status = (s) => {
    const c = statusColours(th, s);
    return { backgroundColor: c.bg, color: c.text };
  };
  return {
    marginInline: 'calc(-1 * var(--page, 0px))',
    borderTop: `1px solid ${p.divider}`,
    '& .row': {
      ...ty.body1,
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      width: '100%',
      padding: '8px var(--page, 0px)',
      minHeight: 56,
      boxSizing: 'border-box',
      color: p.text.primary,
      textAlign: 'start',
      textDecoration: 'none',
      border: 0,
      borderBottom: `1px solid ${p.divider}`,
      background: 'none',
    },
    '& a.row, & button.row': {
      cursor: 'pointer',
      WebkitTapHighlightColor: 'transparent',
      '@media (hover: hover)': { '&:hover': { backgroundColor: p.action.hover } },
      '&:active': { backgroundColor: alpha(p.primary.main, 0.08) },
      '&:focus-visible': { outline: `2px solid ${p.primary.main}`, outlineOffset: -2 },
    },
    // What still has to be done.
    '& .row.wait, & a.row.wait:hover': { backgroundColor: bold ? p.background.paper : WAIT },
    '& .wait small': { color: p.warning.main, fontWeight: 600 },
    '& .icon': { display: 'grid', color: p.primary.main },
    '& .go': { display: 'grid', color: p.text.secondary, marginInlineEnd: -6 },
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
      backgroundColor: p.primary.light,
      color: p.primary.dark,
      fontWeight: 700,
      '& img': { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' },
    },
    // A child's day in one word; what is not the normal case stands out.
    '& .day': { flexShrink: 0, fontSize: '0.92rem', color: p.text.secondary },
    '& .day[data-status=P]': { color: p.success.main },
    '& .day[data-status=A]': { color: p.error.main, fontWeight: 700 },
    '& .day[data-status=L]': { color: p.warning.main, fontWeight: 700 },
    '& .day[data-status=LATE]': { color: p.info.main, fontWeight: 700 },
    // One choice out of a few, side by side (P / A / L).
    '& .picks': { display: 'flex', flexShrink: 0 },
    '& .pick': {
      minWidth: 46,
      minHeight: 44,
      padding: '0 8px',
      marginInlineStart: -1,
      border: bold ? '2px solid #000' : `1px solid ${p.divider}`,
      background: 'none',
      color: p.text.secondary,
      font: 'inherit',
      fontWeight: 700,
      cursor: 'pointer',
      userSelect: 'none',
      touchAction: 'manipulation',
      WebkitTapHighlightColor: 'transparent',
      '&:first-of-type': { borderStartStartRadius: corner, borderEndStartRadius: corner },
      '&:last-of-type': { borderStartEndRadius: corner, borderEndEndRadius: corner },
      '&:focus-visible': { outline: `2px solid ${p.primary.main}`, outlineOffset: 2, zIndex: 1 },
      '&:disabled': { cursor: 'default', color: p.action.disabled },
      ...Object.fromEntries(['P', 'A', 'L', 'LATE'].map((s) => [`&[aria-pressed=true][data-status=${s}]`, status(s)])),
      '& span': { display: 'none', marginInlineStart: 4, fontWeight: 600 },
      [th.breakpoints.up('md')]: { minWidth: 88, '& span': { display: 'inline' } },
    },
  };
});
export default LongList;

// The light amber behind a row that waits for somebody.
export const WAIT = '#FFF4E0';

// A child's photo, or the first letters of the name (also when the photo does not load).
export const Face = ({ name, src }) => (
  <span className="face" aria-hidden>
    {initials(name)}
    {src && <img src={src} alt="" loading="lazy" onError={(e) => (e.currentTarget.hidden = true)} />}
  </span>
);
