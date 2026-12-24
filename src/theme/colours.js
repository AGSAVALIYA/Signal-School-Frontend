// Material You: all colours of the app from one. The chosen colour gives five palettes (main, second and third colour,
// surfaces, quiet texts), and every role takes a fixed lightness ("tone", 0 black to 100 white) from one of them. Tones that
// are 50 apart differ by at least 4.5:1 and tones 40 apart by 3:1, so readability does not depend on the chosen colour.
import { Hct, TonalPalette, argbFromHex, hexFromArgb } from '@material/material-color-utilities';

// How much colour each palette gets: main, second, third, surfaces, quiet texts and lines.
const CHROMA = {
  soft: [24, 12, 16, 4, 5],
  clear: [40, 20, 28, 9, 9],
  bright: [90, 34, 44, 14, 13],
};

export function makeColours({ color, tone, strong }) {
  const seed = Hct.fromInt(argbFromHex(color));
  const [main, second, third, neutral, quiet] = CHROMA[tone];
  const palette = (hue, chroma) => {
    const p = TonalPalette.fromHueAndChroma(hue, chroma);
    return (t) => hexFromArgb(p.tone(t)).toUpperCase();
  };
  // "Clear" keeps a strong colour as strong as it was chosen, and a dark one as dark: deep blue stays deep blue.
  const p = palette(seed.hue, tone === 'clear' ? Math.max(main, seed.chroma) : main);
  const s = palette(seed.hue, second);
  const t = palette(seed.hue + 60, third);
  const n = palette(seed.hue, neutral);
  const v = palette(seed.hue, quiet);
  const deep = strong ? 25 : tone === 'clear' ? Math.round(Math.min(40, Math.max(30, seed.tone))) : 40;
  const on = strong ? 10 : 30;
  return {
    primary: p(deep),
    onPrimary: '#FFFFFF',
    primaryContainer: p(90),
    onPrimaryContainer: p(on),
    inversePrimary: p(Math.max(85, deep + 50)), // on `primary` and on inverseSurface
    secondary: s(strong ? 25 : 40),
    secondaryContainer: s(90),
    onSecondaryContainer: s(on),
    tertiary: t(strong ? 25 : 40),
    tertiaryContainer: t(90),
    onTertiaryContainer: t(on),
    page: n(strong ? 96 : 95), // behind everything
    surface: '#FFFFFF', // rows, fields, tables
    surfaceLow: n(97), // dialogs, menus and sheets, which hold white fields and rows
    surfaceHigh: n(91), // the track of a switch or of tabs, the empty part of a bar
    onSurface: n(10),
    onSurfaceVariant: v(strong ? 20 : 34),
    outline: v(strong ? 30 : 50),
    outlineVariant: v(strong ? 50 : 82),
    inverseSurface: n(20),
    inverseOnSurface: n(95),
  };
}

// For the slider of the editor: any colour as a number from 0 to 360, and back.
export const hueOf = (color) => Math.round(Hct.fromInt(argbFromHex(color)).hue) % 360;
export const fromHue = (hue) => hexFromArgb(Hct.from(hue, 60, 42).toInt()).toUpperCase();
