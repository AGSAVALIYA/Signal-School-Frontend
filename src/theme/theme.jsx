import { alpha, createTheme, decomposeColor } from '@mui/material/styles';
import GrowDialog from '../shared/motion/GrowDialog';
import { SPRING } from '../shared/motion/springs';
import { I } from './icons';
import { clipOf } from './shapes';

// The colours with a meaning are the same in every look: green came, orange on leave, red absent or wrong.
const MEANING = {
  success: ['#0F6B31', '#C8F0D0', '#0B4A23'],
  warning: ['#7E4E00', '#FFDEB0', '#573500'],
  error: ['#BA1A1A', '#FFDAD6', '#8C0009'],
  info: ['#0B5394', '#D6E3FF', '#0C3B6E'],
};
const colour = ([main, light, dark]) => ({ main, light, dark, contrastText: '#FFFFFF' });

// Two opaque colours, one laid thinly over the other: blend('#FFFFFF', '#0B4A8F', 0.08).
export const blend = (under, over, part) => {
  const [a, b] = [under, over].map((x) => decomposeColor(x).values);
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * part)).join(', ')})`;
};

// What everything that can be tapped has in common: a thin layer of its own letters' colour (`--layer` for another one) under
// the pointer. So it shows on every background, also on a coloured card, and never takes the colour of the page behind it.
// The element needs `position`; ButtonBase of MUI has it all through the theme.
export const layer = {
  '&::after': {
    content: '""',
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    backgroundColor: 'var(--layer, currentColor)',
    opacity: 0,
    pointerEvents: 'none',
    transition: `opacity ${SPRING.fade}`,
  },
  '@media (hover: hover)': { '&:hover:not(:disabled, .Mui-disabled)::after': { opacity: 0.1 } },
};

// A button keeps its shape: it gives way a little under the finger and springs back, while a soft circle spreads from there
// (shared/motion/motion.js). `round`: half its height, not more, or corners that change would jump.
export const press = (round, small = 0.97) => ({
  borderRadius: `${round}px`, // with its unit: in `sx` a number means that many times the usual corner
  transition: `transform ${SPRING.fast}, background-color ${SPRING.fade}, color ${SPRING.fade}`,
  '&:active:not(:disabled, .Mui-disabled)': { transform: `scale(${small})`, transitionDuration: '90ms' },
});

const TEXT = '"Google Sans", system-ui, "Noto Sans Devanagari", "Noto Sans Gujarati", sans-serif';
export const ROUNDED = `"Google Sans Rounded", ${TEXT}`;

// The MUI theme for a set of colours (colours.js). `theme.md` holds the Material 3 roles; the palette names them for MUI:
// light = container, dark = letters on that container. Shared by every look: 44 px touch targets, no capitals on buttons
// (they break Indian scripts).
export function buildTheme(c, { strong = false } = {}) {
  const heading = { fontFamily: ROUNDED, fontWeight: 800, letterSpacing: '-0.015em' };
  // Fields are white on the page; on what is white itself (dialogs, tables, blocks) `--field` makes them a step darker.
  const field = { borderRadius: 16, backgroundColor: `var(--field, ${c.surface})` };
  const onWhite = { '--field': c.surfaceHigh };
  const tonal = (bg, fg) => ({
    backgroundColor: bg,
    color: fg,
    ...(strong && { boxShadow: `inset 0 0 0 2px ${fg}` }),
    '&:hover:not(.Mui-disabled)': { backgroundColor: bg },
    '&.Mui-disabled': { backgroundColor: alpha(c.onSurface, 0.08), boxShadow: 'none' },
  });
  // The tick of the chosen one in a list of choices.
  const tick = `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="none" stroke="${c.onSecondaryContainer}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="m5 12.5 4.5 4.5L19 7.5"/></svg>`,
  )}")`;
  const line = `1px solid ${c.outlineVariant}`;
  const head = { fontWeight: 700, color: c.onPrimaryContainer, backgroundColor: c.primaryContainer };

  return createTheme({
    md: { ...c, strong },
    table: { line, head, hover: blend(c.surface, c.primary, 0.08) }, // shared by MUI's tables and <DataTable>
    palette: {
      mode: 'light',
      primary: { main: c.primary, light: c.primaryContainer, dark: c.onPrimaryContainer, contrastText: c.onPrimary },
      secondary: { main: c.secondary, light: c.secondaryContainer, dark: c.onSecondaryContainer, contrastText: '#FFFFFF' },
      tertiary: { main: c.tertiary, light: c.tertiaryContainer, dark: c.onTertiaryContainer, contrastText: '#FFFFFF' },
      ...Object.fromEntries(Object.entries(MEANING).map(([k, v]) => [k, colour(v)])),
      background: { default: c.page, paper: c.surface },
      text: { primary: c.onSurface, secondary: c.onSurfaceVariant },
      divider: c.outlineVariant,
      action: { hover: alpha(c.onSurface, 0.05), selected: c.secondaryContainer },
    },
    shape: { borderRadius: 16 },
    motion: { reducedMotion: 'system' },
    focusVisible: true,
    typography: {
      fontFamily: TEXT,
      fontSize: 15,
      h1: { ...heading, fontSize: '2.1rem', lineHeight: 1.12, '@media (min-width: 600px)': { fontSize: '2.6rem' } },
      h2: { ...heading, fontSize: '1.35rem', lineHeight: 1.25 },
      h3: { ...heading, fontSize: '1.12rem', lineHeight: 1.3 },
      button: { textTransform: 'none', fontWeight: 600, fontSize: '1rem', lineHeight: 1.3 },
      body1: { lineHeight: 1.45 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          ':root': { '--cookie': clipOf('cookie'), '--wait': c.primary },
          '::selection': { background: alpha(c.primary, 0.2) },
          '@media print': { body: { background: '#fff' } },
        },
      },
      MuiButtonBase: { defaultProps: { disableRipple: true }, styleOverrides: { root: layer } },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            minHeight: 44,
            paddingInline: 20,
            ...press(22),
            variants: [
              // The second choice beside a filled button: a pale pill of the same colour.
              { props: { variant: 'tonal' }, style: tonal(c.secondaryContainer, c.onSecondaryContainer) },
              ...['warning', 'error'].map((k) => ({ props: { variant: 'tonal', color: k }, style: tonal(MEANING[k][1], MEANING[k][2]) })),
              // On a coloured background (a message): white with the letters of the message.
              { props: { variant: 'tonal', color: 'inherit' }, style: { ...tonal(c.surface, 'inherit'), boxShadow: 'none' } },
              { props: { variant: 'contained', color: 'primary' }, style: { '&:hover:not(.Mui-disabled)': { backgroundColor: c.primary } } },
              { props: { variant: 'text' }, style: { '&:hover': { backgroundColor: 'transparent' } } },
              // A button that is switched off under the pointer must not keep the colour of "hover".
              { props: { variant: 'contained' }, style: { '&.Mui-disabled, &.Mui-disabled:hover': { backgroundColor: alpha(c.onSurface, 0.12) } } },
            ],
          },
          sizeLarge: { minHeight: 56, fontSize: '1.1rem', ...press(28) },
          sizeSmall: { minHeight: 44, paddingInline: 16, fontSize: '0.95rem' },
          text: { paddingInline: 14 },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: { minWidth: 44, minHeight: 44, ...press(22, 0.92), '&:hover': { backgroundColor: 'transparent' } },
          colorPrimary: tonal(c.secondaryContainer, c.onSecondaryContainer),
        },
      },
      MuiFab: {
        styleOverrides: {
          root: {
            ...press(20, 0.95),
            fontSize: '1.05rem',
            boxShadow: `0 4px 12px ${alpha(c.onSurface, 0.28)}`,
          },
          extended: { height: 60, paddingInline: 22, borderRadius: 20 },
          primary: { '&:hover:not(.Mui-disabled)': { backgroundColor: c.primary } },
        },
      },
      MuiTextField: {
        defaultProps: { fullWidth: true },
        // A filter says its value; its name is only spoken.
        styleOverrides: {
          root: { '&.pill .MuiInputLabel-root': { position: 'absolute', width: 1, height: 1, margin: 0, overflow: 'hidden', clipPath: 'inset(50%)' } },
        },
      },
      // The name of a field stands above it, always in sight and in full; a red star says that it is needed.
      MuiInputLabel: {
        defaultProps: { shrink: true },
        styleOverrides: {
          root: {
            position: 'static',
            transform: 'none',
            maxWidth: 'none',
            marginBottom: 6,
            overflow: 'visible',
            whiteSpace: 'normal',
            pointerEvents: 'auto',
            fontSize: '1rem',
            fontWeight: 700,
            lineHeight: 1.3,
            '&, &.Mui-focused, &.Mui-error': { color: c.onSurface },
            '&.Mui-disabled': { color: c.onSurfaceVariant },
            '& .MuiFormLabel-asterisk': { color: MEANING.error[0] },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            ...field,
            minHeight: 54,
            transition: `background-color ${SPRING.fade}`,
            '&.MuiInputBase-sizeSmall': { minHeight: 44, '& > .MuiInputBase-input': { padding: '9px 14px' } },
            '&.MuiInputBase-multiline': { minHeight: 0, padding: 0 }, // the text has its own room, as in a box of one line
            // No line around it, but for "easier to read"; a strong one while it is used.
            '& .MuiOutlinedInput-notchedOutline': {
              top: 0,
              borderWidth: 2,
              borderColor: strong ? c.outline : 'transparent',
              transition: `border-color ${SPRING.fade}`,
              '& legend': { display: 'none' },
            },
            '@media (hover: hover)': {
              '&:hover:not(.Mui-focused, .Mui-disabled, .Mui-error) .MuiOutlinedInput-notchedOutline': { borderColor: strong ? c.outline : c.outlineVariant },
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: c.primary },
            '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: MEANING.error[0] },
            '&.Mui-disabled': { backgroundColor: alpha(c.onSurface, 0.05) },
            // Searching is no question on a form: a pill. So is a filter beside the search (<TextField select className="pill">):
            // it says its value, coloured while it is in use.
            '&:has(input[type=search])': { borderRadius: 28, minHeight: 56 },
            '.pill &': { borderRadius: 28, minHeight: 56, fontWeight: 600 },
            '.pill.used &': { backgroundColor: c.secondaryContainer, color: c.onSecondaryContainer },
          },
          // The white of the browser's own calendar field and the text start where the label starts.
          input: { padding: '14px 16px' },
        },
      },
      // The × of a chosen subject, big enough for a thumb.
      MuiChip: {
        styleOverrides: { root: { height: 40, borderRadius: 20 }, deleteIcon: { boxSizing: 'content-box', padding: 9, margin: '0 -4px 0 -8px', fontSize: 22 } },
      },
      MuiFormHelperText: { styleOverrides: { root: { fontSize: '0.88rem' } } },
      MuiSwitch: {
        styleOverrides: {
          root: { width: 52, height: 32, padding: 0, flexShrink: 0, overflow: 'visible' },
          track: { borderRadius: 16, opacity: 1, boxSizing: 'border-box', backgroundColor: c.surfaceHigh, border: `2px solid ${c.outline}` },
          thumb: { width: 24, height: 24, boxShadow: 'none', backgroundColor: c.outline, transform: 'scale(.67)', transition: `transform ${SPRING.fast}` },
          switchBase: {
            padding: 4,
            transition: `transform ${SPRING.fast}`,
            '&:active .MuiSwitch-thumb': { transform: 'scale(1.12)' },
            '&.Mui-checked': {
              transform: 'translateX(20px)',
              '& .MuiSwitch-thumb': { transform: 'none', backgroundColor: '#fff' },
              '&:active .MuiSwitch-thumb': { transform: 'scale(1.12)' },
              '& + .MuiSwitch-track': { opacity: 1, backgroundColor: c.primary, borderColor: c.primary },
            },
          },
        },
      },
      MuiAvatar: { styleOverrides: { colorDefault: { backgroundColor: c.primaryContainer, color: c.onPrimaryContainer, fontWeight: 700 } } },
      // Rows that open a page: a light tint under the finger.
      MuiListItemButton: { styleOverrides: { root: { '--layer': c.primary, transition: 'none', '&:hover': { backgroundColor: 'transparent' } } } },
      MuiPaper: { styleOverrides: { rounded: { borderRadius: 16 } } },
      // Choices are pieces of one list: a small gap between them, small corners inside, round where the list ends.
      MuiMenu: {
        styleOverrides: {
          paper: {
            backgroundColor: c.surfaceHigh,
            borderRadius: 20,
            boxShadow: `0 6px 24px ${alpha(c.onSurface, 0.22)}`,
            ...(strong && { border: `2px solid ${c.outline}` }),
          },
          list: { padding: 4, display: 'grid', gap: 2 },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            minHeight: 48,
            padding: '8px 16px',
            borderRadius: 6,
            whiteSpace: 'normal',
            fontWeight: 500,
            '&, &:hover, &.Mui-focusVisible': { backgroundColor: c.surfaceLow },
            '&:first-of-type': { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
            '&:last-of-type': { borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
            '&.Mui-focusVisible::after': { opacity: 0.12 },
            '&.Mui-selected, &.Mui-selected:hover, &.Mui-selected.Mui-focusVisible': {
              paddingRight: 48,
              color: c.onSecondaryContainer,
              background: `${c.secondaryContainer} ${tick} right 14px center / 22px no-repeat`,
              fontWeight: 700,
            },
          },
        },
      },
      MuiDialog: {
        defaultProps: { fullWidth: true, maxWidth: 'sm', slots: { transition: GrowDialog }, transitionDuration: { enter: 200, exit: 130 } },
        styleOverrides: {
          paper: {
            ...onWhite,
            borderRadius: 28,
            backgroundColor: c.surfaceLow,
            backgroundImage: 'none',
            margin: 16,
            ...(strong && { border: `2px solid ${c.outline}` }),
          },
          paperFullScreen: { margin: 0, borderRadius: 0, border: 0 },
          // On a phone a dialog rests at the lower edge, where the thumb is.
          root: {
            '@media (max-width: 599.95px)': {
              '& .MuiDialog-container': { alignItems: 'flex-end' },
              '& .MuiDialog-paper:not(.MuiDialog-paperFullScreen)': {
                width: '100%',
                maxWidth: '100%',
                maxHeight: 'calc(100% - 32px)',
                margin: 0,
                borderRadius: '32px 32px 0 0',
                paddingBottom: 'env(safe-area-inset-bottom, 0px)',
              },
            },
          },
        },
      },
      MuiDialogTitle: { styleOverrides: { root: { ...heading, fontSize: '1.4rem', padding: '22px 24px 10px' } } },
      MuiDialogActions: { styleOverrides: { root: { padding: '12px 24px 22px', gap: 8, '& > :not(style) ~ :not(style)': { marginLeft: 0 } } } },
      MuiAlert: {
        defaultProps: {
          iconMapping: {
            success: <I.tick fontSize="inherit" />,
            info: <I.info fontSize="inherit" />,
            warning: <I.warning fontSize="inherit" />,
            error: <I.error fontSize="inherit" />,
          },
        },
        styleOverrides: {
          root: {
            borderRadius: 20,
            fontSize: '1rem',
            lineHeight: 1.4,
            padding: '8px 16px',
            alignItems: 'center',
            '&:has(.MuiAlertTitle-root)': { alignItems: 'flex-start' },
          },
          // The sign stands on a small cookie.
          icon: {
            flexShrink: 0,
            width: 32,
            height: 32,
            padding: 0,
            marginRight: 12,
            display: 'grid',
            placeItems: 'center',
            fontSize: 19,
            opacity: 1,
            clipPath: 'var(--cookie)',
          },
          standard: {
            variants: Object.entries(MEANING).map(([severity, [main, light, dark]]) => ({
              props: { severity },
              style: {
                backgroundColor: severity === 'info' ? c.secondaryContainer : light,
                color: severity === 'info' ? c.onSecondaryContainer : dark,
                ...(strong && { boxShadow: `inset 0 0 0 2px ${dark}` }),
                '& .MuiAlert-icon': { backgroundColor: severity === 'info' ? c.primary : main, color: '#fff' },
              },
            })),
          },
          filled: {
            boxShadow: `0 6px 20px ${alpha(c.onSurface, 0.3)}`,
            variants: Object.entries(MEANING).map(([severity, [main]]) => ({
              props: { severity },
              style: { '& .MuiAlert-icon': { backgroundColor: '#fff', color: severity === 'info' ? c.primary : main } },
            })),
          },
          action: { alignItems: 'center', padding: '0 0 0 12px', marginRight: -4 },
        },
      },
      MuiAccordion: {
        defaultProps: { elevation: 0, disableGutters: true },
        styleOverrides: {
          root: {
            ...onWhite,
            backgroundColor: c.surface,
            '&::before': { display: 'none' },
          },
        },
      },
      MuiAccordionSummary: { styleOverrides: { root: { minHeight: 60 }, expandIconWrapper: { transition: `transform ${SPRING.fast}` } } },
      MuiAccordionDetails: { styleOverrides: { root: { padding: '0 16px 12px' } } },
      // Lines between the rows and between the columns, so that the eye does not slip. The frame around it is <TableBox>.
      MuiTable: {
        styleOverrides: {
          root: { ...onWhite, borderCollapse: 'separate', borderSpacing: 0, backgroundColor: c.surface },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: { borderBottom: line, borderRight: line, fontSize: '0.95rem', '&:last-child': { borderRight: 0 }, 'tr:last-child > &': { borderBottom: 0 } },
          head: { ...head, 'tr:last-child > &': { borderBottom: line } },
        },
      },
      // Only turns: a circle that also changes its length is redrawn by the phone's processor 60 times a second.
      MuiCircularProgress: { defaultProps: { disableShrink: true } },
      MuiLinearProgress: { styleOverrides: { root: { height: 10, borderRadius: 5, backgroundColor: c.surfaceHigh }, bar: { borderRadius: 5 } } },
      MuiListItemIcon: { styleOverrides: { root: { minWidth: 40, color: 'inherit' } } },
      MuiTooltip: {
        styleOverrides: {
          tooltip: { fontSize: '0.88rem', backgroundColor: c.inverseSurface, color: c.inverseOnSurface, borderRadius: 8, padding: '6px 10px' },
        },
      },
      MuiBackdrop: { styleOverrides: { root: { '&:not(.MuiBackdrop-invisible)': { backgroundColor: alpha(c.onSurface, 0.45) } } } },
    },
  });
}
