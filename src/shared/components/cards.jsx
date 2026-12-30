// The cards of Material 3 Expressive: rich tones of the school's colour, big letters, and shapes that turn into their place.
// A small shape holds a number, a tick, a step or the picture of what the card is about; the large ones belong to <Greeting>.
import { Box, Button, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { I } from '../../theme/icons';
import { ROUNDED, layer, press } from '../../theme/theme';
import { SPRING } from '../motion/springs';
import { BigShapes, Shape } from './Shape';
import { HelpTip, useTitle } from './ui';

// Card, letters on it, shape on it. Green, amber and red mean the same as everywhere: done, waits, absent.
const tones = ({ md, palette: p }) => ({
  primary: [md.primaryContainer, md.onPrimaryContainer, md.primary],
  tertiary: [md.tertiaryContainer, md.onTertiaryContainer, md.tertiary],
  plain: [md.surface, md.onSurface, md.primary],
  ...Object.fromEntries(['success', 'warning', 'error'].map((k) => [k, [p[k].light, p[k].dark, p[k].main]])),
});
const card = (th, tone, round, opens) => {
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
    ...(opens
      ? {
          ...press(round, 0.98),
          ...layer,
          position: 'relative',
          cursor: 'pointer',
          WebkitTapHighlightColor: 'transparent',
          '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: 2 },
        }
      : { borderRadius: `${round}px` }),
    // The shape turns a little when the card is pointed at, and on under the finger.
    '& .shape': { transition: `transform ${SPRING.normal}` },
    ...(opens && { '@media (hover: hover)': { ...layer['@media (hover: hover)'], '&:hover .shape': { transform: 'rotate(20deg)' } } }),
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
        '& .in b': { fontFamily: ROUNDED, fontSize: '2.1rem', fontWeight: 800, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' },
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
    <Box className="card-in" component={to ? RouterLink : component} to={to} sx={[(th) => ({ ...card(th, tone, 32, to), p: { xs: 2.25, sm: 3 } }), sx]}>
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
      ...press(32),
      minHeight: 64,
      fontSize: '1.2rem',
      fontWeight: 700,
      '& .MuiButton-startIcon > svg': { fontSize: 26 },
      '&.Mui-disabled': { bgcolor: 'primary.main', color: 'primary.contrastText', opacity: 0.7 },
    }}
  />
);

// The start of the day: who is greeted, how things stand in one sentence, and what one does most, as pills. It is the heading
// of its page (`tab`: the name of the screen in the browser tab).
//   <Greeting date="Wednesday, 30 December" title="Namaste, Sunita" note="All classes are done"><Action primary to="/attendance" …/></Greeting>
export function Greeting({ date, title, tab, note, help, children }) {
  useTitle(tab);
  return (
    <Box
      className="card-in"
      sx={(th) => ({
        ...card(th, 'primary', 36),
        position: 'relative',
        isolation: 'isolate',
        mb: { xs: 2, md: 3 },
        p: { xs: 2.5, md: 4.5 },
        pt: { xs: 2, md: 4 },
        '& > .shapes': { position: 'absolute', inset: 0, zIndex: -1, borderRadius: 'inherit' },
      })}
    >
      <span className="shapes">
        <BigShapes size="clamp(15rem, 34vw, 26rem)" />
      </span>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, minHeight: 44 }}>
        <Typography sx={{ flex: 1, minWidth: 0, fontWeight: 600 }}>{date}</Typography>
        {help && <HelpTip text={help} />}
      </Box>
      <Typography
        variant="h1"
        sx={{ mt: 0.5, fontSize: { xs: 'min(2.5rem, 11vw)', md: '3.4rem' }, lineHeight: 1.05, overflowWrap: 'break-word', textWrap: 'balance' }}
      >
        {title}
      </Typography>
      {note && <Typography sx={{ mt: 1, fontWeight: 600, fontSize: { xs: '1.1rem', md: '1.25rem' }, lineHeight: 1.3, maxWidth: '34rem' }}>{note}</Typography>}
      {children && <Box sx={{ mt: { xs: 2.25, md: 3 }, display: 'flex', flexWrap: 'wrap', gap: 1 }}>{children}</Box>}
    </Box>
  );
}
// One of its pills. `primary`: the one thing to do now, filled and larger. `small`: not on a phone, which shows few.
export function Action({ primary, small, icon, children, ...props }) {
  const Icon = I[icon];
  return (
    <Button
      variant={primary ? 'contained' : 'tonal'}
      startIcon={<Icon />}
      component={props.to ? RouterLink : 'button'}
      {...props}
      sx={{
        ...press(28),
        minHeight: 56,
        px: 2.5,
        fontSize: primary ? '1.15rem' : '1.02rem',
        fontWeight: 700,
        flex: { xs: primary ? '1 1 100%' : '1 1 auto', sm: '0 0 auto' },
        ...(small && { display: { xs: 'none', sm: 'inline-flex' } }),
        ...(!primary && { bgcolor: 'background.paper', color: 'primary.dark' }),
        '& .MuiButton-startIcon > svg': { fontSize: 24 },
      }}
    >
      {children}
    </Button>
  );
}

// How the school stands, in numbers: three beside each other on a computer, two on a phone. Each opens the screen behind it.
//   <Figures><Figure to="/attendance" icon="tick" tone="success" label="Came today" value={210} detail="of 235 children" /></Figures>
export const Figures = ({ children }) => (
  <Box
    sx={{
      display: 'grid',
      gap: { xs: 1, md: 1.5 },
      gridTemplateColumns: { xs: 'repeat(auto-fit, minmax(min(100%, 9.2rem), 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
    }}
  >
    {children}
  </Box>
);
export function Figure({ to, icon, shape = 'cookie', tone = 'primary', label, value, detail }) {
  return (
    <Box
      className="card-in"
      component={to ? RouterLink : 'div'}
      to={to}
      sx={(th) => ({
        ...card(th, tone, 28, to),
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) auto',
        alignContent: 'space-between',
        columnGap: 1,
        p: { xs: 1.75, md: 2.5 },
        minHeight: { xs: 132, md: 148 },
        '--badge': { xs: '3.1rem', md: '4.6rem' },
        '& > .badge': { gridArea: { xs: '2 / 2', md: '1 / 2 / span 3' }, alignSelf: 'center' },
        '& > .label, & > .detail': { gridColumn: { xs: '1 / -1', md: 1 }, lineHeight: 1.25 },
        '& > .label': { fontWeight: 700, fontSize: { md: '1.08rem' } },
        '& > .value': {
          gridColumn: 1,
          fontFamily: ROUNDED,
          fontWeight: 800,
          fontSize: { xs: '2.3rem', md: '3rem' },
          lineHeight: 1.1,
          letterSpacing: '-0.03em',
          fontVariantNumeric: 'tabular-nums',
        },
        '& > .detail': { fontWeight: 500, fontSize: '0.92rem' },
      })}
    >
      {/* Read as one sentence: "Came today 210 of 235 children". */}
      <span className="label">{label} </span>
      <span className="value">{value} </span>
      <span className="badge">
        <Badge icon={icon} shape={shape} tone={tone} size="var(--badge)" />
      </span>
      <span className="detail">{detail}</span>
    </Box>
  );
}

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
        ...card(th, tone, 28, to || onClick),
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
          <Box component="b" sx={{ display: 'block', fontFamily: ROUNDED, fontSize: '2rem', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.02em' }}>
            {value}
          </Box>
        )}
        {label}
      </Box>
    </Box>
  );
}
