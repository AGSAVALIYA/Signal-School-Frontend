// The looks a principal can choose for the school (School settings → Look). There is no dark look: phones are used
// outdoors and printed pages must match the screen. Every look keeps text ≥ 4.5:1 against its background
// (checked in looks.test.js), 44 px touch targets and the same layout; looks differ in colour, fonts, corners and icons. Ids are stored by the API (Signal-School-Backend src/modules/schools/themes.js); the first is the default.
//
// Every look is drawn like a school register: the page itself is the paper, thin lines separate the rows, nothing sits in
// a box, and one strong block (`now`) holds what has to be done now.
//
// Fields: palette (MUI; background.default is the page, divider its lines), font/headingFont (CSS stacks), radius (dialogs,
// blocks), buttonRadius, bold (2 px black borders), now (the strong block: bg, fg, note for the line that says what is
// open), bar (app bar colours; `stripe` is a decorative line under it), nav (side menu: 'pill' | 'bar' | 'tab'),
// background (page CSS), icons (lazy icon set, src/theme/icons/<id>.js).

const INDIC = '"Noto Sans Devanagari", "Noto Sans Gujarati"';
const stack = (...fonts) => [...fonts, INDIC, 'system-ui', 'sans-serif'].join(', ');

export const LOOKS = {
  // Calm deep blue on a white page. Green, orange and red appear only with a meaning (present, leave, absent, and errors);
  // the school's own traffic light stays in the stripe under its name.
  signal: {
    palette: {
      primary: { main: '#0B4A8F', light: '#E3EDF9', dark: '#083768', contrastText: '#FFFFFF' },
      secondary: { main: '#13803A', light: '#E3F5E8', contrastText: '#FFFFFF' },
      success: { main: '#13803A', contrastText: '#FFFFFF' },
      warning: { main: '#925600', contrastText: '#FFFFFF' },
      error: { main: '#C5221F', contrastText: '#FFFFFF' },
      info: { main: '#0B5394', contrastText: '#FFFFFF' },
      background: { default: '#FFFFFF', paper: '#FFFFFF' },
      text: { primary: '#16243A', secondary: '#55606E' },
      divider: '#DDE3EB',
    },
    font: stack('"DM Sans"'),
    headingFont: stack('"Radio Canada Big"', '"DM Sans"'),
    radius: 12,
    buttonRadius: 12,
    now: { bg: '#0B4A8F', fg: '#FFFFFF', note: '#FFD48A' },
    bar: { bg: '#FFFFFF', fg: '#16243A', stripe: 'linear-gradient(90deg, #ED1427 0 33.3%, #FF910B 33.3% 66.6%, #23BC14 66.6%)' },
    nav: 'bar',
    background: '#FFFFFF',
    icons: () => import('./icons/signal.js'),
  },
  // A classroom blackboard: deep green bar with chalk-yellow accents, handwritten headings, warm paper.
  chalkboard: {
    palette: {
      primary: { main: '#22684D', light: '#E2EFE8', dark: '#1F4A3A', contrastText: '#FFFFFF' },
      secondary: { main: '#8A5A00', light: '#FBF1D3', contrastText: '#FFFFFF' },
      success: { main: '#22684D', contrastText: '#FFFFFF' },
      warning: { main: '#8A5A00', contrastText: '#FFFFFF' },
      error: { main: '#B3261E', contrastText: '#FFFFFF' },
      info: { main: '#0B5394', contrastText: '#FFFFFF' },
      background: { default: '#FFFDF7', paper: '#FFFDF7' },
      text: { primary: '#1E2A24', secondary: '#55625A' },
      divider: '#DDD6C3',
    },
    font: stack('"Noto Sans"'),
    headingFont: stack('Kalam', '"Noto Sans"'),
    radius: 6,
    buttonRadius: 6,
    now: { bg: '#1F4A3A', fg: '#FFFFFF', note: '#F4D35E' },
    bar: { bg: '#1F4A3A', fg: '#FFFFFF', accent: '#F4D35E', stripe: 'repeating-linear-gradient(90deg, #8B5E34 0 18px, #A0703F 18px 36px)' },
    nav: 'bar',
    background: '#FFFDF7',
    icons: () => import('./icons/chalkboard.js'),
  },
  // An exercise book: blue ink and blue lines on white paper with the red margin line, Hind, sharp corners.
  notebook: {
    palette: {
      primary: { main: '#1D4ED8', light: '#E3EAFD', dark: '#1E3A8A', contrastText: '#FFFFFF' },
      secondary: { main: '#BE185D', light: '#FCE7F1', contrastText: '#FFFFFF' },
      success: { main: '#15803D', contrastText: '#FFFFFF' },
      warning: { main: '#9A5B00', contrastText: '#FFFFFF' },
      error: { main: '#B91C1C', contrastText: '#FFFFFF' },
      info: { main: '#1E40AF', contrastText: '#FFFFFF' },
      background: { default: '#FFFFFF', paper: '#FFFFFF' },
      text: { primary: '#1E293B', secondary: '#475569' },
      divider: '#C6D4F5',
    },
    font: stack('Hind', '"Hind Vadodara"'),
    headingFont: stack('Hind', '"Hind Vadodara"'),
    radius: 4,
    buttonRadius: 4,
    now: { bg: '#1D4ED8', fg: '#FFFFFF', note: '#FDE68A' },
    bar: { bg: '#1D4ED8', fg: '#FFFFFF', stripe: 'linear-gradient(#F472B6, #F472B6)' },
    nav: 'tab',
    background: 'linear-gradient(90deg, #FFFFFF 0 6px, #F5A3C2 6px 7px, #FFFFFF 7px)',
    icons: () => import('./icons/notebook.js'),
  },
  // Festive marigold: saffron to maroon, rounded Baloo letters on cream, two-tone icons.
  marigold: {
    palette: {
      primary: { main: '#B23A0B', light: '#FDEBDC', dark: '#8A2C08', contrastText: '#FFFFFF' },
      secondary: { main: '#8E1B47', light: '#F9E1EA', contrastText: '#FFFFFF' },
      success: { main: '#2F7D32', contrastText: '#FFFFFF' },
      warning: { main: '#A15C00', contrastText: '#FFFFFF' },
      error: { main: '#B3261E', contrastText: '#FFFFFF' },
      info: { main: '#0B5394', contrastText: '#FFFFFF' },
      background: { default: '#FFFAF3', paper: '#FFFFFF' },
      text: { primary: '#3B1D0F', secondary: '#6E4B36' },
      divider: '#F2DCC4',
    },
    font: stack('"Baloo 2"', '"Baloo Bhai 2"'),
    headingFont: stack('"Baloo 2"', '"Baloo Bhai 2"'),
    radius: 18,
    buttonRadius: 22,
    now: { bg: '#8E1B47', fg: '#FFFFFF', note: '#FDE68A' },
    bar: {
      bg: 'linear-gradient(100deg, #C2410C, #8E1B47)',
      fg: '#FFFFFF',
      stripe: 'repeating-linear-gradient(90deg, #F59E0B 0 10px, #FDE68A 10px 14px, #DC2626 14px 24px, #FDE68A 24px 28px)',
    },
    nav: 'pill',
    background: '#FFFAF3',
    icons: () => import('./icons/marigold.js'),
  },
  // The original calm teal look.
  classic: {
    palette: {
      primary: { main: '#0B5F72', light: '#D3E6EA', dark: '#0B3F4B', contrastText: '#FFFFFF' },
      secondary: { main: '#8A4B0F', light: '#F6E7D8', contrastText: '#FFFFFF' },
      success: { main: '#1E7A3C', contrastText: '#FFFFFF' },
      warning: { main: '#9A5B00', contrastText: '#FFFFFF' },
      error: { main: '#B3261E', contrastText: '#FFFFFF' },
      info: { main: '#0B5394', contrastText: '#FFFFFF' },
      background: { default: '#FFFFFF', paper: '#FFFFFF' },
      text: { primary: '#14262B', secondary: '#4A5F64' },
      divider: '#DCE5E6',
    },
    font: stack('"Noto Sans"'),
    headingFont: stack('"Noto Sans"'),
    radius: 10,
    buttonRadius: 10,
    now: { bg: '#0B5F72', fg: '#FFFFFF', note: '#FFD48A' },
    bar: { bg: '#FFFFFF', fg: '#14262B' },
    nav: 'pill',
    background: '#FFFFFF',
    icons: () => import('./icons/classic.js'),
  },
  // For weak eyesight and bright sunlight: black on white, thick borders, larger letters, yellow focus ring.
  clear: {
    palette: {
      primary: { main: '#0038A8', light: '#E0E8FF', dark: '#002270', contrastText: '#FFFFFF' },
      secondary: { main: '#000000', light: '#EEEEEE', contrastText: '#FFFFFF' },
      success: { main: '#00602B', contrastText: '#FFFFFF' },
      warning: { main: '#7A4500', contrastText: '#FFFFFF' },
      error: { main: '#A50E0E', contrastText: '#FFFFFF' },
      info: { main: '#0038A8', contrastText: '#FFFFFF' },
      background: { default: '#FFFFFF', paper: '#FFFFFF' },
      text: { primary: '#000000', secondary: '#262626' },
      divider: '#000000',
    },
    font: stack('"Atkinson Hyperlegible"', '"Noto Sans"'),
    headingFont: stack('"Atkinson Hyperlegible"', '"Noto Sans"'),
    fontSize: 16.5,
    radius: 8,
    buttonRadius: 8,
    bold: true,
    now: { bg: '#000000', fg: '#FFFFFF', note: '#FFD400' },
    bar: { bg: '#FFFFFF', fg: '#000000', stripe: 'linear-gradient(#000, #000)' },
    nav: 'bar',
    background: '#FFFFFF',
    focus: '#FFD400',
    icons: () => import('./icons/clear.js'),
  },
};

export const LOOK_IDS = Object.keys(LOOKS);
export const DEFAULT_LOOK = 'signal';
export const lookOf = (id) => (id in LOOKS ? id : DEFAULT_LOOK);
