// The round shapes with soft waves of Material 3 Expressive (cookie, clover, sun …): a circle whose radius goes up and down
// `waves` times, by `depth` (0 … 0.2), the first one at `from`. All have the same number of points, so one can turn into another.
const POINTS = 72;
const points = ([waves, depth, from = 0], count = POINTS) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * 2 * Math.PI;
    const r = 50 * (1 - depth + depth * Math.cos(waves * (a - from)));
    return [50 + r * Math.sin(a), 50 - r * Math.cos(a)].map((x) => x.toFixed(1));
  });

export const SHAPES = {
  circle: [1, 0],
  clover: [4, 0.13, Math.PI / 4],
  flower: [6, 0.09],
  sun: [8, 0.08],
  cookie: [12, 0.045],
};
// For an SVG <path d>, and for the CSS clip-path of a picture. `count`: more points for a shape as large as a card.
export const pathOf = (name, count) =>
  `M${points(SHAPES[name], count)
    .map((p) => p.join(' '))
    .join('L')}Z`;
export const clipOf = (name) =>
  `polygon(${points(SHAPES[name])
    .map((p) => p.map((x) => `${x}%`).join(' '))
    .join(',')})`;
