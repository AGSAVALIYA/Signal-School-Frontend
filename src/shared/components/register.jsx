// The pieces every screen is built from, in the manner of a school register: the page is the paper, lines separate the
// rows, headings stand above them, nothing sits in a box. One strong block (<Now>) holds what has to be done now.
import { useId } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router';
import { useIcons } from '../../theme/LookContext';
import { SIGNAL } from '../utils/statusColours';
import LongList from './LongList';

export const Rows = LongList;

// One line: <Row to="/students" icon="students" title="Children" detail="17 in class" end="8 of 16" />
// With `to` or `onClick` the whole line is the button, and an arrow says so.
export function Row({ to, onClick, icon, face, title, detail, end, wait, children, className = '', ...rest }) {
  const I = useIcons();
  const Icon = icon && I[icon];
  const opens = Boolean(to || onClick);
  const Tag = to ? RouterLink : onClick ? 'button' : 'div';
  return (
    <Tag className={`row${wait ? ' wait' : ''} ${className}`.trim()} to={to} onClick={onClick} type={Tag === 'button' ? 'button' : undefined} {...rest}>
      {Icon && (
        <span className="icon">
          <Icon />
        </span>
      )}
      {face}
      <span className="main">
        <b>{title}</b>
        {detail && <small>{detail}</small>}
      </span>
      {end !== undefined && end !== null && <span className="end">{end}</span>}
      {children}
      {opens && (
        <span className="go">
          <I.chevron />
        </span>
      )}
    </Tag>
  );
}

// A heading and what belongs to it. `action`: one small button at the end of the heading. `form`: text fields follow, whose
// labels stand on their border and need room.
export function Section({ title, note, action, form, children, level = 'h2', sx }) {
  const id = useId();
  return (
    <Box component="section" aria-labelledby={title ? id : undefined} sx={sx}>
      {title && (
        <Stack direction="row" sx={{ alignItems: 'center', columnGap: 2, mb: form ? 1.75 : 0.75, minHeight: action ? 44 : 0 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography id={id} variant="h2" component={level}>
              {title}
            </Typography>
            {note && <Typography sx={{ color: 'text.secondary', fontSize: '0.95rem' }}>{note}</Typography>}
          </Box>
          {action}
        </Stack>
      )}
      {children}
    </Box>
  );
}

// The one strong block of a screen: what to do now. On a phone from edge to edge.
//   <Now title="Std 1 A" side="17 children" note="Attendance not taken yet"><NowButton …>Take attendance</NowButton></Now>
export function Now({ title, side, note, children, level = 'h2', sx }) {
  return (
    <Box
      sx={(th) => ({
        bgcolor: th.look.now.bg,
        color: th.look.now.fg,
        mx: { xs: 'calc(-1 * var(--page, 0px))', sm: 0 },
        px: { xs: 'var(--page, 16px)', sm: 3 },
        py: 2.25,
        borderRadius: { xs: 0, sm: `${th.look.radius}px` },
        ...sx,
      })}
    >
      <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', columnGap: 2, flexWrap: 'wrap' }}>
        <Typography component={level} sx={(th) => ({ fontFamily: th.look.headingFont, fontWeight: 700, fontSize: '2.1rem', lineHeight: 1.12 })}>
          {title}
        </Typography>
        {side && <span>{side}</span>}
      </Stack>
      {note && <Typography sx={(th) => ({ mt: 0.75, fontWeight: 600, color: th.look.now.note })}>{note}</Typography>}
      {children && <Box sx={{ mt: 2 }}>{children}</Box>}
    </Box>
  );
}

export const NowButton = (props) => (
  <Button
    fullWidth
    size="large"
    {...props}
    sx={(th) => ({
      minHeight: 56,
      fontSize: '1.1rem',
      fontWeight: 700,
      bgcolor: '#fff',
      color: th.look.now.bg,
      '&:hover': { bgcolor: '#F1F5FA' },
    })}
  />
);

// A big number with its meaning, read as one: "103 meals to serve".
export function Figure({ value, label, tone, to }) {
  return (
    <Box
      component={to ? RouterLink : 'div'}
      to={to}
      sx={{ display: 'block', minWidth: 0, color: 'text.primary', textDecoration: 'none', ...(to && { '&:hover .label': { textDecoration: 'underline' } }) }}
    >
      <Box
        component="span"
        sx={(th) => ({
          display: 'block',
          fontFamily: th.look.headingFont,
          fontWeight: 700,
          fontSize: '2.7rem',
          lineHeight: 1.05,
          fontVariantNumeric: 'tabular-nums',
          color: tone ? `${tone}.main` : 'inherit',
        })}
      >
        {value ?? '–'}
      </Box>{' '}
      <span className="label">{label}</span>
    </Box>
  );
}
export const Figures = ({ children }) => <Stack sx={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: { xs: 3.5, sm: 6 }, rowGap: 2 }}>{children}</Stack>;

const Bar = styled('span')(({ theme: th }) => ({
  display: 'flex',
  gap: 2,
  height: 12,
  '& i': { borderRadius: 2 },
  '& .P': { backgroundColor: th.palette.success.main },
  '& .L': { backgroundColor: SIGNAL.L },
  '& .A': { backgroundColor: th.palette.error.main },
}));

// A class's day as a traffic light: green came, orange on leave, red absent. The numbers stand beside it, always.
export const SignalBar = ({ present, leave, absent }) => (
  <Bar aria-hidden>
    {[
      ['P', present],
      ['L', leave],
      ['A', absent],
    ].map(([k, n]) => n > 0 && <i key={k} className={k} style={{ flex: n }} />)}
  </Bar>
);

// How far a subject is: one piece per topic, taught ones filled. One element, however many topics there are; when the
// pieces would become too thin to count (or `plain`, for a whole class), a plain bar.
export const Topics = styled('span', { shouldForwardProp: (k) => !['done', 'total', 'plain'].includes(k) })(({ theme: th, done, total, plain }) => {
  const gaps =
    !plain && total > 1 && total <= 40
      ? `repeating-linear-gradient(90deg, transparent 0 calc(${100 / total}% - 2px), ${th.palette.background.default} calc(${100 / total}% - 2px) ${100 / total}%), `
      : '';
  const at = total ? (100 * done) / total : 0;
  const full = total > 0 && done >= total;
  return {
    display: 'block',
    height: 8,
    background: `${gaps}linear-gradient(90deg, ${th.palette[full ? 'success' : 'primary'].main} ${at}%, ${th.look?.bold ? '#C9C9C9' : '#E3E8EF'} ${at}%)`,
  };
});

// Label and value, one under the other like in the school's register. Empty ones are left out.
export const Facts = ({ children }) => (
  <Box
    component="dl"
    sx={{
      m: 0,
      mx: 'calc(-1 * var(--page, 0px))',
      borderTop: 1,
      borderColor: 'divider',
      columnGap: 5,
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))',
    }}
  >
    {children}
  </Box>
);
export function Fact({ label, children }) {
  if (children === null || children === undefined || children === '' || children === false) return null;
  return (
    <Box sx={{ display: 'flex', gap: 2, alignItems: 'baseline', px: 'var(--page, 0px)', py: 1.1, borderBottom: 1, borderColor: 'divider' }}>
      {/* With very large letters the longest word decides, so that it is not cut in two. */}
      <Box component="dt" sx={{ flex: '0 0 38%', minWidth: 'min-content', maxWidth: 180, color: 'text.secondary' }}>
        {label}
      </Box>
      <Box component="dd" sx={{ m: 0, flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        {children}
      </Box>
    </Box>
  );
}

// The buttons of a form that is longer than the screen: always in reach, above the bottom menu of a phone.
export const BottomBar = ({ children, sx }) => (
  <Box
    sx={{
      position: 'sticky',
      bottom: { xs: 'calc(68px + env(safe-area-inset-bottom, 0px))', md: 0 },
      zIndex: 5,
      display: 'flex',
      gap: 1,
      alignItems: 'center',
      mx: 'calc(-1 * var(--page, 0px))',
      px: 'var(--page, 0px)',
      py: 1.25,
      bgcolor: 'background.default',
      borderTop: 1,
      borderColor: 'divider',
      ...sx,
    }}
  >
    {children}
  </Box>
);

// An entry of several lines (a diary note, a check-up): lines from edge to edge, like the rows.
export const Entry = styled('article')(({ theme: th }) => ({
  marginInline: 'calc(-1 * var(--page, 0px))',
  padding: '8px var(--page, 0px)',
  borderTop: `1px solid ${th.palette.divider}`,
  '&:last-of-type': { borderBottom: `1px solid ${th.palette.divider}` },
}));

// A sheet of paper on the screen: what is printed (report card, leaving certificate).
export const Sheet = styled('article')(({ theme: th }) => ({
  maxWidth: 800,
  marginInline: 'auto',
  padding: th.spacing(2),
  border: `1px solid ${th.palette.divider}`,
  backgroundColor: '#fff',
  [th.breakpoints.up('sm')]: { padding: th.spacing(4) },
  '@media print': { border: 0, padding: 0, maxWidth: 'none' },
}));
