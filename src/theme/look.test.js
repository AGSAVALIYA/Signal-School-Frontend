import { getContrastRatio } from '@mui/material/styles';
import { DEFAULT_COLOURS, DEFAULT_LOOK, SWATCHES, TONES, cleanLook } from './look';
import { fromHue, hueOf, makeColours } from './colours';
import { SHAPES, pathOf } from './shapes';
import { buildTheme } from './theme';

const COLOURS = [...Object.values(SWATCHES), ...Array.from({ length: 24 }, (_, i) => fromHue(i * 15)), '#000000', '#FFFFFF', '#FFFF00', '#777777'];

it('whatever is chosen, everything stays readable', () => {
  const bad = [];
  for (const color of COLOURS)
    for (const tone of TONES)
      for (const strong of [false, true]) {
        const c = makeColours({ color, tone, strong });
        const { palette: p } = buildTheme(c, { strong });
        const need = (what, a, b, ratio) => getContrastRatio(a, b) < ratio && bad.push(`${color} ${tone} ${strong} ${what}: ${getContrastRatio(a, b)}`);
        for (const [text, on] of [
          ...['primary', 'secondary', 'tertiary'].map((on) => ['onPrimary', on]),
          ['onPrimaryContainer', 'primaryContainer'],
          ['onSecondaryContainer', 'secondaryContainer'],
          ['onTertiaryContainer', 'tertiaryContainer'],
          ['inverseOnSurface', 'inverseSurface'],
          ...['page', 'surface', 'surfaceLow'].flatMap((on) => ['primary', 'onSurface', 'onSurfaceVariant'].map((text) => [text, on])),
          ['onSurfaceVariant', 'surfaceHigh'],
        ])
          need(`${text} on ${on}`, c[text], c[on], strong ? 6.5 : 4.5);
        need('border of a field', c.outline, c.page, 3);
        for (const k of ['success', 'warning', 'error', 'info']) {
          need(k, p[k].main, c.page, 4.5);
          need(`${k} container`, p[k].dark, p[k].light, 4.5);
        }
      }
  expect(bad).toEqual([]);
});

it('the usual look is written down as it is worked out', () => expect(DEFAULT_COLOURS).toEqual(makeColours(DEFAULT_LOOK)));

it('a look from elsewhere is only used when it is complete', () => {
  expect(cleanLook({ color: '#2E7D32', tone: 'soft', strong: true, more: 1 })).toEqual({ color: '#2E7D32', tone: 'soft', strong: true });
  for (const x of [null, undefined, {}, { color: 'red', tone: 'soft' }, { color: '#2E7D32', tone: 'loud' }]) expect(cleanLook(x)).toEqual(DEFAULT_LOOK);
});

it('the slider keeps the place it was put on', () => {
  for (let hue = 0; hue < 360; hue += 30) expect(Math.abs(hueOf(fromHue(hue)) - hue)).toBeLessThan(4);
});

it('one shape can turn into another: all have the same number of points', () => {
  expect(new Set(Object.keys(SHAPES).map((s) => pathOf(s).split('L').length)).size).toBe(1);
});
