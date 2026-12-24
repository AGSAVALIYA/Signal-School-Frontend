// The look of the app is made from three simple choices: one colour, how strong it shows, and "easier to read" for weak
// eyes. Everything else is worked out from them (colours.js), so that no choice can make the app hard to read. The school has
// a look, and everyone may have an own one. The API checks the same three fields (Signal-School-Backend
// src/modules/schools/look.js).
export const TONES = ['soft', 'clear', 'bright'];
export const DEFAULT_LOOK = { color: '#0B4A8F', tone: 'clear', strong: false };

// The colours one can tap. (Not pure red: red means absent.)
export const SWATCHES = {
  blue: '#0B4A8F',
  sky: '#0077B6',
  teal: '#00696E',
  green: '#2E7D32',
  olive: '#6B7000',
  gold: '#9A6A00',
  orange: '#B3541E',
  pink: '#B0366B',
  purple: '#8E4585',
  violet: '#5B5BD6',
};

export const cleanLook = (look) =>
  look && /^#[0-9A-F]{6}$/.test(look.color) && TONES.includes(look.tone) ? { color: look.color, tone: look.tone, strong: Boolean(look.strong) } : DEFAULT_LOOK;
export const sameLook = (a, b) => a.color === b.color && a.tone === b.tone && a.strong === b.strong;

// The colours of DEFAULT_LOOK, written down so that most phones never load the code that works them out (look.test.js
// compares them).
export const DEFAULT_COLOURS = {
  primary: '#0D4B90',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D6E3FF',
  onPrimaryContainer: '#01468B',
  inversePrimary: '#C0D5FF',
  secondary: '#525F77',
  secondaryContainer: '#D6E3FF',
  onSecondaryContainer: '#3A475E',
  tertiary: '#72547A',
  tertiaryContainer: '#FAD7FF',
  onTertiaryContainer: '#593C61',
  page: '#EEF0FC',
  surface: '#FFFFFF',
  surfaceLow: '#F5F6FF',
  surfaceHigh: '#E2E5F0',
  onSurface: '#181C23',
  onSurfaceVariant: '#4C5059',
  outline: '#737781',
  outlineVariant: '#C9CCD7',
  inverseSurface: '#2C3039',
  inverseOnSurface: '#EEF0FC',
};
