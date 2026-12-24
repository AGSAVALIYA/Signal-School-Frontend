import { Box, keyframes } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { SPRING } from '../motion/springs';
import { pathOf } from '../../theme/shapes';

// A soft wavy shape (theme/shapes.js) in the colour of the text around it, for decoration: <Shape name="sun" size={160} />
export const Shape = ({ name, size, sx, ...rest }) => (
  <Box component="svg" viewBox="0 0 100 100" aria-hidden sx={{ display: 'block', flexShrink: 0, width: size, height: size, ...sx }} {...rest}>
    <path fill="currentColor" d={pathOf(name)} />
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
