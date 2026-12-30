// The movement of Material 3 Expressive, as CSS timings. Things that move or change their shape use a spring, which goes a
// little too far and comes back; colours and fading use none, because a colour cannot go "too far".
export const SPRING = {
  fast: '350ms cubic-bezier(0.42, 1.67, 0.21, 0.9)', // buttons, switches, small things under the finger
  normal: '500ms cubic-bezier(0.38, 1.21, 0.22, 1)', // things that cross a part of the screen
  corner: '280ms cubic-bezier(0.2, 0, 0, 1)', // corners: without the bounce, which would take them past square and back
  fade: '150ms cubic-bezier(0.31, 0.94, 0.34, 1)',
};
// The same for Element.animate(): { duration, easing }
export const spring = (kind) => {
  const [ms, ...easing] = SPRING[kind].split(' ');
  return { duration: parseInt(ms, 10), easing: easing.join(' ') };
};
