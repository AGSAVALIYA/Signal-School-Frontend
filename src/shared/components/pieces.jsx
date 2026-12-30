// The pieces every screen is built from, in Material 3 Expressive: a pale page in the school's colour, white blocks joined to
// one rounded shape, big headings, and one big button (<Now>) for what has to be done now.
import { useId } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router';
import { I } from '../../theme/icons';
import { SIGNAL } from '../utils/statusColours';
import { press } from '../../theme/theme';
import { NAV_SPACE } from '../utils/layout';
import LongList, { INNER, ROUND, outlined } from './LongList';

export const Rows = LongList;

// One line: <Row to="/students" icon="students" title="Children" detail="17 in class" end="8 of 16" />
// With `to` or `onClick` the whole line is the button, and an arrow says so.
export function Row({ to, onClick, icon, face, title, detail, end, wait, children, className = '', ...rest }) {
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

// What to do now, first on its screen: white like every block, so that the one big button in the school's colour is what the
// eye finds. `wait`: it is late already, said in amber like every row that waits.
//   <Now title="Std 1 A" note="Attendance not taken yet" wait><NowButton …>Take attendance</NowButton></Now>
// `joined`: the first piece of a <Rows>, when the rows below belong to the same thing (a class, setting up a school).
export function Now({ title, note, wait, joined, children, level = 'h2', sx }) {
  return (
    <Box
      className="rise"
      sx={[
        (th) => ({
          bgcolor: 'background.paper',
          borderRadius: joined ? `${th.md.strong ? 0 : INNER}px` : `${ROUND}px`,
          p: { xs: 2, sm: 2.5 },
          ...(th.md.strong && !joined && { border: `1px solid ${th.md.outline}` }),
        }),
        sx,
      ]}
    >
      <Typography variant="h2" component={level} sx={{ fontSize: '1.9rem', lineHeight: 1.15 }}>
        {title}
      </Typography>
      {note && <Typography sx={{ mt: 0.5, fontWeight: wait ? 600 : 400, color: wait ? 'warning.dark' : 'text.secondary' }}>{note}</Typography>}
      {children && <Box sx={{ mt: 2 }}>{children}</Box>}
    </Box>
  );
}

export const NowButton = (props) => (
  <Button
    variant="contained"
    fullWidth
    size="large"
    {...props}
    // Switched off for a moment while it saves: paler, not grey, so that it does not flicker.
    sx={{ fontSize: '1.15rem', fontWeight: 700, '&.Mui-disabled': { bgcolor: 'primary.main', color: 'primary.contrastText', opacity: 0.7 } }}
  />
);

// A big number with its meaning, read as one: "103 children came". `tone` 'error' when the number is bad news.
export function Figure({ value, label, tone, to }) {
  return (
    <Box
      className="rise"
      component={to ? RouterLink : 'div'}
      to={to}
      sx={(th) => ({
        display: 'block',
        minWidth: 0,
        p: 2,
        textDecoration: 'none',
        bgcolor: tone ? `${tone}.light` : 'primary.light',
        color: tone ? `${tone}.dark` : 'primary.dark',
        ...(to ? press(24, 40) : { borderRadius: '24px' }),
        ...(th.md.strong && { boxShadow: 'inset 0 0 0 2px currentColor' }),
      })}
    >
      <Box
        component="span"
        sx={{ display: 'block', fontWeight: 700, fontSize: '3rem', lineHeight: 1.05, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}
      >
        {value ?? '–'}
      </Box>{' '}
      <Box component="span" sx={{ fontWeight: 600 }}>
        {label}
      </Box>
    </Box>
  );
}
export const Figures = ({ children }) => (
  <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 130px), 1fr))' }}>{children}</Box>
);

const Bar = styled('span')(({ theme: th }) => ({
  display: 'flex',
  gap: 3,
  height: 14,
  '& i': { borderRadius: 7, minWidth: 8 },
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

// How far a subject is: one smooth line, filled as far as the topics are taught; green when all are. "8 of 16" stands beside it,
// always. The same shape as the line of a day's attendance.
export const Topics = styled('span', { shouldForwardProp: (k) => !['done', 'total'].includes(k) })(({ theme: th, done, total }) => {
  const all = total > 0 && done >= total;
  const part = { content: '""', height: '100%', borderRadius: 5 };
  return {
    display: 'flex',
    gap: 3,
    height: 10,
    ...(done > 0 && { '&::before': { ...part, flex: `${done} 0 10px`, backgroundColor: th.palette[all ? 'success' : 'primary'].main } }),
    ...(!all && {
      '&::after': { ...part, flex: `${total - done || 1} 0 10px`, backgroundColor: th.md.strong ? th.md.outlineVariant : th.md.primaryContainer },
    }),
  };
});

// Label and value, one under the other. Empty ones are left out.
export const Facts = ({ children }) => (
  <Box
    component="dl"
    sx={(th) => ({
      m: 0,
      display: 'grid',
      gap: th.md.strong ? '1px' : '2px',
      ...(th.md.strong && { border: `1px solid ${th.md.outline}`, '&& > *': { borderRadius: 0, boxShadow: `0 0 0 1px ${th.md.outline}` } }),
      borderRadius: `${ROUND}px`,
      overflow: 'clip',
      gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))',
    })}
  >
    {children}
  </Box>
);
export function Fact({ label, children }) {
  if (children === null || children === undefined || children === '' || children === false) return null;
  return (
    <Box sx={{ display: 'flex', gap: 2, alignItems: 'baseline', px: 2, py: 1.4, bgcolor: 'background.paper', borderRadius: `${INNER}px` }}>
      {/* With very large letters the longest word decides, so that it is not cut in two. */}
      <Box component="dt" sx={{ flex: '0 0 38%', minWidth: 'min-content', maxWidth: 180, color: 'text.secondary' }}>
        {label}
      </Box>
      <Box component="dd" sx={{ m: 0, flex: 1, minWidth: 0, fontWeight: 500, overflowWrap: 'anywhere' }}>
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
      bottom: { xs: NAV_SPACE, md: 0 },
      zIndex: 5,
      display: 'flex',
      gap: 1,
      alignItems: 'center',
      mx: 'calc(-1 * var(--page, 0px))',
      px: 'var(--page, 0px)',
      py: 1.25,
      bgcolor: 'background.default',
      ...sx,
    }}
  >
    {children}
  </Box>
);

// A white block for what is no row: a diary note, a check-up, a small form. Several below each other join to one shape in
// <Blocks>.
export const Block = styled('div')(({ theme: th }) => ({
  padding: '14px 16px',
  borderRadius: ROUND,
  backgroundColor: th.md.surface,
  ...(th.md.strong && { border: `1px solid ${th.md.outline}` }),
}));
export const Blocks = styled('div')(({ theme: th }) => ({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: 2,
  borderRadius: ROUND,
  overflow: 'clip',
  '&& > *': { borderRadius: INNER },
  ...outlined(th, '&& > *'),
}));

// A sheet of paper on the screen: what is printed (report card, leaving certificate).
export const Sheet = styled('article')(({ theme: th }) => ({
  maxWidth: 800,
  marginInline: 'auto',
  padding: th.spacing(2),
  borderRadius: ROUND,
  backgroundColor: '#fff',
  [th.breakpoints.up('sm')]: { padding: th.spacing(4) },
  '@media print': { padding: 0, maxWidth: 'none' },
}));

// The frame of a table: rounded, and a table wider than the screen is pushed sideways inside it.
export const TableBox = styled('div')(({ theme: th }) => ({
  overflowX: 'auto',
  borderRadius: 16,
  border: `1px solid ${th.md.outlineVariant}`,
  backgroundColor: th.md.surface,
  '&:focus-visible': { outline: `3px solid ${th.md.primary}` },
  '@media print': { overflow: 'visible', borderRadius: 0 },
}));
