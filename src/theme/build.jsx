import { createTheme, alpha } from '@mui/material/styles';
import { LOOKS, lookOf } from './looks';
import GrowDialog from '../shared/motion/GrowDialog';

// Buttons sink a little under the finger and spring back. (No ripple: on a cheap phone it costs a redraw per tap.)
const PRESS = 'transform .22s cubic-bezier(.2, 1.4, .4, 1)';
const press = (scale) => ({ transition: PRESS, '&:active': { transform: `scale(${scale})`, transitionDuration: '.06s' } });

// MUI theme for a look. Shared by every look: larger base text, ≥ 44 px touch targets, no capitals on buttons (they
// break Indian scripts), dialogs full width. `theme.look` carries the look's own tokens and icons for the app shell.
export function buildTheme(id, icons) {
  const look = LOOKS[lookOf(id)];
  const p = look.palette;
  const r = look.radius;
  const inputRadius = Math.min(r, 12);
  const { bold } = look;
  const A = icons || {};

  return createTheme({
    look: { id: lookOf(id), ...look, icons: A },
    palette: { mode: 'light', ...p },
    shape: { borderRadius: inputRadius },
    motion: { reducedMotion: 'system' },
    focusVisible: true,
    typography: {
      fontFamily: look.font,
      fontSize: look.fontSize || 15,
      h1: { fontFamily: look.headingFont, fontSize: '1.7rem', lineHeight: 1.18, fontWeight: 700, letterSpacing: '-0.01em' },
      h2: { fontFamily: look.headingFont, fontSize: '1.2rem', lineHeight: 1.3, fontWeight: 700 },
      h3: { fontFamily: look.headingFont, fontSize: '1.08rem', lineHeight: 1.35, fontWeight: 700 },
      button: { textTransform: 'none', fontWeight: bold ? 700 : 600, fontSize: '1rem' },
      body1: { lineHeight: 1.5 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { background: look.background, backgroundAttachment: 'scroll' },
          '::selection': { background: alpha(p.primary.main, 0.2) },
          ...(look.focus && {
            '*:focus-visible': { outline: '3px solid #000 !important', boxShadow: `0 0 0 6px ${look.focus} !important` },
            a: { textDecorationThickness: 2 },
          }),
        },
      },
      MuiButtonBase: { defaultProps: { disableRipple: true } },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { minHeight: 44, borderRadius: look.buttonRadius, paddingInline: 18, ...press(0.96) },
          sizeLarge: { minHeight: 52, fontSize: '1.05rem' },
          sizeSmall: { minHeight: 44, paddingInline: 14, fontSize: '0.95rem' },
          outlined: bold ? { borderWidth: 2, borderColor: '#000', '&:hover': { borderWidth: 2 } } : { borderColor: alpha(p.primary.main, 0.45) },
        },
      },
      MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44, ...press(0.88) } } },
      MuiFab: { styleOverrides: { root: { borderRadius: Math.max(look.buttonRadius, 12), ...press(0.95) } } },
      MuiTextField: { defaultProps: { fullWidth: true } },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: inputRadius,
            backgroundColor: p.background.paper,
            ...(bold && { '& .MuiOutlinedInput-notchedOutline': { borderWidth: 2, borderColor: '#000' } }),
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: Math.max(4, r / 2), ...(bold && { border: '2px solid #000' }) },
          label: { fontWeight: 600 },
        },
      },
      MuiToggleButton: {
        // Unselected choices in the secondary text colour (the default grey is too faint on tinted rows).
        styleOverrides: {
          root: {
            borderRadius: Math.min(r, 12),
            color: p.text.secondary,
            transition: 'none', // the tapped letter changes colour at once
            ...(bold && { border: '2px solid #000' }),
            '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: p.primary.light, color: p.primary.dark, fontWeight: 700 },
          },
        },
      },
      MuiAvatar: {
        styleOverrides: { colorDefault: { backgroundColor: p.primary.light, color: p.primary.dark, fontWeight: 700 } },
      },
      // Rows that open a page: a light tint under the finger.
      MuiListItemButton: { styleOverrides: { root: { transition: 'none', '&:active': { backgroundColor: alpha(p.primary.main, 0.08) } } } },
      MuiPaper: {
        styleOverrides: { outlined: { borderRadius: r, border: bold ? '2px solid #000' : `1px solid ${p.divider}` }, rounded: { borderRadius: r } },
      },
      MuiDialog: {
        defaultProps: { fullWidth: true, maxWidth: 'sm', slots: { transition: GrowDialog }, transitionDuration: { enter: 200, exit: 130 } },
        styleOverrides: { paper: { borderRadius: Math.max(r, 8), ...(bold && { border: '2px solid #000' }) } },
      },
      MuiDialogTitle: { styleOverrides: { root: { fontFamily: look.headingFont, fontWeight: 700 } } },
      MuiAlert: {
        defaultProps: {
          iconMapping: {
            success: <A.success fontSize="inherit" />,
            info: <A.info fontSize="inherit" />,
            warning: <A.warning fontSize="inherit" />,
            error: <A.error fontSize="inherit" />,
          },
        },
        styleOverrides: { root: { borderRadius: Math.min(r, 12), fontSize: '0.95rem', ...(bold && { border: '2px solid currentColor' }) } },
      },
      // Chapters that unfold: lines like every other row.
      MuiAccordion: {
        defaultProps: { elevation: 0, square: true, disableGutters: true },
        styleOverrides: {
          root: {
            marginInline: 'calc(-1 * var(--page, 0px))',
            backgroundColor: 'transparent',
            borderBottom: `1px solid ${p.divider}`,
            '&::before': { display: 'none' },
          },
        },
      },
      MuiAccordionSummary: { styleOverrides: { root: { minHeight: 56, paddingInline: 'var(--page, 0px)' } } },
      MuiAccordionDetails: { styleOverrides: { root: { padding: '0 var(--page, 0px) 8px' } } },
      MuiTableCell: {
        styleOverrides: {
          head: { fontWeight: 600, color: p.text.secondary, backgroundColor: p.background.default },
          root: bold ? { borderBottom: '1px solid #000' } : {},
        },
      },
      // Words on a line, the open one underlined.
      MuiTab: { styleOverrides: { root: { minHeight: 48, minWidth: 0, padding: '10px 0', fontWeight: 600, fontSize: '1rem' } } },
      MuiTabs: {
        styleOverrides: {
          root: { borderBottom: `1px solid ${p.divider}`, marginInline: 'calc(-1 * var(--page, 0px))', paddingInline: 'var(--page, 0px)' },
          list: { gap: 24 },
          indicator: { height: 3 },
        },
      },
      MuiBottomNavigationAction: {
        styleOverrides: {
          root: { minWidth: 0, padding: '6px 4px', transition: 'none', '&.Mui-selected': { color: p.primary.main } },
          // Five words share the width of a small phone, also with large text.
          label: {
            fontSize: 'min(0.78rem, 3.25vw)',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            transition: 'none',
            '&.Mui-selected': { fontSize: 'min(0.78rem, 3.25vw)', fontWeight: 700 },
          },
        },
      },
      // Only turns: a circle that also changes its length is redrawn by the phone's processor 60 times a second.
      MuiCircularProgress: { defaultProps: { disableShrink: true } },
      MuiListItemIcon: { styleOverrides: { root: { minWidth: 40 } } },
      MuiTooltip: { styleOverrides: { tooltip: { fontSize: '0.85rem' } } },
    },
  });
}
