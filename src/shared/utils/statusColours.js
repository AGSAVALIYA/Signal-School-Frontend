import { alpha, darken } from '@mui/material/styles';

export const STATUS_COLOR = { P: 'success', A: 'error', L: 'warning', LATE: 'info' };

// The traffic light of the attendance bars: green came, orange on leave, red absent. (Orange as a surface; as text it is
// too pale, there `warning` is used.)
export const SIGNAL = { P: 'success.main', L: '#E08600', A: 'error.main' };

// Colours of an attendance status. "Present" is the normal case and stays pale, so that absent and leave catch the eye.
export function statusColours(theme, status) {
  const c = theme.palette[STATUS_COLOR[status]];
  if (status !== 'P' || theme.look?.bold) return { bg: c.main, text: c.contrastText };
  return { bg: alpha(c.main, 0.14), text: darken(c.main, 0.3) };
}
