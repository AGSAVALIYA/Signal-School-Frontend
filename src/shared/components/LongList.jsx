import { alpha, styled } from '@mui/material/styles';
import { initials } from '../utils/format';
import { statusColours } from '../utils/statusColours';

// Rows of the lists that teachers open many times a day (a class's attendance sheet, the children, the subjects). They
// are plain elements that this one component styles: a phone builds a list of 50 several times faster than with MUI
// components in every row. Use it only for long lists; everywhere else the MUI components are fine.
// Give the rows `t` as a prop: useTranslation in every row costs as much as the row itself.
//   <LongList><a className="row"><Face …/><span className="main"><b>Name</b><small>Details</small></span></a></LongList>
const LongList = styled('div')(({ theme: th }) => {
  const { palette: p, typography: ty } = th;
  const bold = th.look?.surface === 'bold';
  const status = (s) => {
    const c = statusColours(th, s);
    return { backgroundColor: c.bg, color: c.text };
  };
  return {
    '& .row': {
      ...ty.body1,
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '8px 16px',
      minHeight: 56,
      boxSizing: 'border-box',
      color: p.text.primary,
      textDecoration: 'none',
      borderBottom: `1px solid ${p.divider}`,
      '&:last-child': { borderBottom: 0 },
    },
    '& a.row': {
      WebkitTapHighlightColor: 'transparent',
      '@media (hover: hover)': { '&:hover': { backgroundColor: p.action.hover } },
      '&:active': { backgroundColor: alpha(p.primary.main, 0.08) },
      '&:focus-visible': { outline: `2px solid ${p.primary.main}`, outlineOffset: -2 },
    },
    '& .main': { flex: 1, minWidth: 0, overflowWrap: 'anywhere' },
    '& .main b': { display: 'block', fontWeight: 600 },
    '& small': { ...ty.body2, color: p.text.secondary },
    '& .main small': { display: 'block' },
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
    '& .pill': {
      flexShrink: 0,
      padding: '3px 8px',
      borderRadius: th.look?.buttonRadius === 999 ? 999 : Math.max(4, (th.look?.radius ?? 8) / 2),
      border: bold ? '2px solid #000' : '1px solid transparent',
      fontSize: '0.8125rem',
      lineHeight: 1.3,
      fontWeight: 600,
      whiteSpace: 'nowrap',
      ...Object.fromEntries(['P', 'A', 'L', 'LATE'].map((s) => [`&[data-status=${s}]`, status(s)])),
      '&:not([data-status])': { borderColor: bold ? '#000' : p.divider },
    },
    // One choice out of a few, side by side (P / A / L).
    '& .picks': { display: 'flex', flexShrink: 0 },
    '& .pick': {
      minWidth: 44,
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
      '&:first-of-type': { borderStartStartRadius: Math.min(th.look?.radius ?? 8, 12), borderEndStartRadius: Math.min(th.look?.radius ?? 8, 12) },
      '&:last-of-type': { borderStartEndRadius: Math.min(th.look?.radius ?? 8, 12), borderEndEndRadius: Math.min(th.look?.radius ?? 8, 12) },
      '&:focus-visible': { outline: `2px solid ${p.primary.main}`, outlineOffset: 2, zIndex: 1 },
      '&:disabled': { cursor: 'default', color: p.action.disabled },
      ...Object.fromEntries(['P', 'A', 'L', 'LATE'].map((s) => [`&[aria-pressed=true][data-status=${s}]`, status(s)])),
      '& span': { display: 'none', marginInlineStart: 4, fontWeight: 600 },
      [th.breakpoints.up('md')]: { minWidth: 88, '& span': { display: 'inline' } },
    },
    '& .bar': { height: 10, borderRadius: 5, backgroundColor: p.action.hover, overflow: 'hidden' },
    '& .bar i': { display: 'block', height: '100%', borderRadius: 5, backgroundColor: p.primary.main },
    '& .bar .full': { backgroundColor: p.success.main },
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
