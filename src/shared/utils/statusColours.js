import { alpha, darken } from '@mui/material/styles';

export const STATUS_COLOR = { P: 'success', A: 'error', L: 'warning', LATE: 'info' };

// Colours of an attendance status. "Present" is the normal case and stays pale, so that absent and leave catch the eye.
export function statusColours(theme, status) {
  const c = theme.palette[STATUS_COLOR[status]];
  if (status !== 'P' || theme.look?.surface === 'bold') return { bg: c.main, text: c.contrastText };
  return { bg: alpha(c.main, 0.14), text: darken(c.main, 0.3) };
}
