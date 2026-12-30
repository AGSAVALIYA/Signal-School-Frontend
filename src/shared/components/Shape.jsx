import { Box, keyframes } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { SPRING } from '../motion/springs';
import { pathOf } from '../../theme/shapes';

// A soft wavy shape (theme/shapes.js) in the colour of the text around it, for decoration: <Shape name="sun" size={160} />
export const Shape = ({ name, size, points, sx, ...rest }) => (
  <Box component="svg" viewBox="0 0 100 100" aria-hidden sx={{ display: 'block', flexShrink: 0, width: size, height: size, ...sx }} {...rest}>
    <path fill="currentColor" d={pathOf(name, points)} />
  </Box>
);

// The large shapes at the edge of a greeting, in two tones of the look: they lie behind the card's own letters, are cut by its
// corners and turn into place once. Not for "easier to read", and never behind anything but a greeting (AGENTS.md).
const BIG = [
  { name: 'cookie', tone: 'primary', size: 1, right: -0.28, top: -0.34 },
  { name: 'flower', tone: 'tertiary', size: 0.42, right: 0.62, top: -0.2, wide: true }, // on a phone the date stands there
  { name: 'sun', tone: 'primary', size: 0.34, right: 0.1, bottom: -0.12 },
];
export const BigShapes = ({ size }) => (
  <Box
    aria-hidden
    sx={(th) => ({
      display: th.md.strong ? 'none' : undefined,
      position: 'absolute',
      inset: 0,
      overflow: 'hidden',
      borderRadius: 'inherit',
      pointerEvents: 'none',
      '--s': size,
      '& svg': { position: 'absolute' },
    })}
  >
    {BIG.map(({ name, tone, size: part, wide, ...edges }) => (
      <Shape
        key={name}
        name={name}
        points={240}
        className="turn-in"
        size={`calc(var(--s) * ${part})`}
        sx={{
          color: `${tone}.main`,
          ...(wide && { display: { xs: 'none', md: 'block' } }),
          opacity: tone === 'primary' ? 0.14 : 0.2,
          ...Object.fromEntries(Object.entries(edges).map(([k, x]) => [k, `calc(var(--s) * ${x})`])),
        }}
      />
    ))}
  </Box>
);

// Waiting: one shape turns into the next. The turning is done by the graphics chip, so it goes on while the phone works;
// a browser that cannot change shapes only turns.
const ORDER = ['cookie', 'clover', 'sun', 'flower'];
const steps = (style) => Object.assign({}, ...[...ORDER, ORDER[0]].map((s, i) => ({ [`${(100 * i) / ORDER.length}%`]: style(s, i) })));
const change = keyframes(steps((s) => ({ d: `path("${pathOf(s)}")` })));
const turn = keyframes(steps((_, i) => ({ transform: `rotate(${i * 90}deg)` })));
const SPRINGY = SPRING.fast.split(' ').slice(1).join(' ');

export function Loader({ size = 56 }) {
  const { t } = useTranslation();
  return (
    <Box
      role="progressbar"
      aria-label={t('common.loading')}
      sx={{
        width: size,
        height: size,
        color: 'primary.main',
        animation: `${turn} 2.6s ${SPRINGY} infinite`,
        '& path': { animation: `${change} 2.6s ${SPRINGY} infinite` },
      }}
    >
      <Shape name="cookie" size="100%" />
    </Box>
  );
}
