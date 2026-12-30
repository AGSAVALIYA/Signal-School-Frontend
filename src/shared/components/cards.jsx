// The cards of Material 3 Expressive: rich tones of the school's colour, big letters, and shapes that turn into their place.
// A shape is never only decoration: it holds a number, a tick, a step or the picture of what the card is about.
import { Box, Button, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { I } from '../../theme/icons';
import { press } from '../../theme/theme';
import { Shape } from './Shape';

// Card, letters on it, shape on it. Green, amber and red mean the same as everywhere: done, waits, absent.
const tones = ({ md, palette: p }) => ({
  primary: [md.primaryContainer, md.onPrimaryContainer, md.primary],
  tertiary: [md.tertiaryContainer, md.onTertiaryContainer, md.tertiary],
  plain: [md.surface, md.onSurface, md.primary],
  ...Object.fromEntries(['success', 'warning', 'error'].map((k) => [k, [p[k].light, p[k].dark, p[k].main]])),
});
const card = (th, tone, round, pressed) => {
  const [bg, fg] = tones(th)[tone];
  return {
    display: 'block',
    width: '100%',
    border: 0,
    font: 'inherit',
    textAlign: 'start',
    textDecoration: 'none',
    backgroundColor: bg,
    color: fg,
    ...(th.md.strong && { boxShadow: 'inset 0 0 0 2px currentColor' }),
    ...(pressed
      ? { ...press(round, pressed), cursor: 'pointer', '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: 2 } }
      : { borderRadius: `${round}px` }),
    // The shape turns a little under the finger.
    '& .shape': { transition: 'transform .5s cubic-bezier(0.38, 1.21, 0.22, 1)' },
    '&:active .shape': { transform: 'rotate(45deg)' },
  };
};

// "17 children", as the languages say it, in two pieces: the number large, the word small.
export const counted = (text, n) => ({ value: n, label: text.replace(String(n), '').trim() });

// A shape with something in it: <Badge value={17} label="children" />, <Badge icon="tick" shape="sun" tone="success" />
export function Badge({ value, label, icon, shape = 'cookie', tone = 'primary', size = '6.4rem', to }) {
  const Icon = icon && I[icon];
  return (
    <Box
      component={to ? RouterLink : 'span'}
      to={to}
      sx={(th) => ({
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
        width: size,
        height: size,
        textDecoration: 'none',
        color: tones(th)[tone][2],
        '& > *': { gridArea: '1 / 1' },
        // A shape that turns is painted over what comes after it, unless that has its own layer.
        '& .in': { position: 'relative', zIndex: 1, display: 'grid', justifyItems: 'center', color: '#fff', lineHeight: 1.05, textAlign: 'center' },
        '& .in b': { fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' },
        '& .in small': { fontSize: '0.82rem', fontWeight: 600, maxWidth: '4.8rem' },
        '& .in svg': { fontSize: `calc(${size} * .46)` },
        ...(to && { '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: 2, borderRadius: '50%' } }),
      })}
    >
      <span className="shape" style={{ width: '100%', height: '100%' }}>
        <Shape name={shape} size="100%" className="turn-in" />
      </span>
      <span className="in pop-in">
        {Icon && <Icon />}
        {value !== undefined && <b>{value}</b>}
        {label && <small>{label}</small>}
      </span>
    </Box>
  );
}

// The one big card of a screen: what to do now, or how today went.
//   <Hero title="Std 1 A" note="Attendance not taken yet" badge={<Badge value={17} label="children" />}><HeroButton …/></Hero>
// With `to` the whole card is the button. Sizes stop growing with the width of the phone, so that very large letters fit.
export function Hero({ title, note, badge, tone = 'primary', to, component = 'div', level = 'h2', titleSize = 'min(2.5rem, 11vw)', children, sx }) {
  return (
    <Box className="card-in" component={to ? RouterLink : component} to={to} sx={[(th) => ({ ...card(th, tone, 32, to && 48), p: { xs: 2.25, sm: 3 } }), sx]}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h2" component={level} sx={{ fontSize: titleSize, fontWeight: 800, lineHeight: 1.08, overflowWrap: 'break-word' }}>
            {title}
          </Typography>
          {note && <Typography sx={{ mt: 0.75, fontWeight: 600, fontSize: '1.05rem', lineHeight: 1.3, textWrap: 'balance' }}>{note}</Typography>}
        </Box>
        {badge}
      </Box>
      {children && <Box sx={{ mt: 2.25 }}>{children}</Box>}
    </Box>
  );
}

export const HeroButton = (props) => (
  <Button
    variant="contained"
    fullWidth
    {...props}
    // Switched off for a moment while it saves: paler, not grey, so that it does not flicker.
    sx={{
      ...press(32, 18),
      minHeight: 64,
      fontSize: '1.2rem',
      fontWeight: 700,
      '& .MuiButton-startIcon > svg': { fontSize: 26 },
      '&.Mui-disabled': { bgcolor: 'primary.main', color: 'primary.contrastText', opacity: 0.7 },
    }}
  />
);

// Two or three places to go, side by side: <Tiles><Tile to="/students" icon="students" label="Children" /></Tiles>
export const Tiles = ({ children }) => (
  <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 6.2rem), 1fr))' }}>{children}</Box>
);
export function Tile({ to, onClick, icon, shape = 'clover', tone = 'primary', value, label }) {
  const Icon = I[icon];
  const Tag = to ? RouterLink : onClick ? 'button' : 'div';
  return (
    <Box
      className="card-in"
      component={Tag}
      to={to}
      onClick={onClick}
      type={Tag === 'button' ? 'button' : undefined}
      sx={(th) => ({
        ...card(th, tone, 28, (to || onClick) && 44),
        display: 'flex',
        flexDirection: 'column',
        gap: 1.25,
        p: 1.75,
        minHeight: 116,
        '& .round': { display: 'grid', width: '3rem', height: '3rem', color: tones(th)[tone][2], '& > *': { gridArea: '1 / 1' } },
        '& .round > svg': { position: 'relative', zIndex: 1, color: '#fff', fontSize: '1.6rem', placeSelf: 'center' },
      })}
    >
      <span className="round">
        <span className="shape">
          <Shape name={shape} size="100%" className="turn-in" />
        </span>
        <Icon />
      </span>
      <Box component="span" sx={{ mt: 'auto', fontWeight: 700, lineHeight: 1.2, textWrap: 'balance' }}>
        {value !== undefined && (
          <Box component="b" sx={{ display: 'block', fontSize: '2rem', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.02em' }}>
            {value}
          </Box>
        )}
        {label}
      </Box>
    </Box>
  );
}
