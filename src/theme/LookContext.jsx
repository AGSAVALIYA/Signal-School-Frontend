import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { DEFAULT_COLOURS, DEFAULT_LOOK, cleanLook, sameLook } from './look';
import { buildTheme } from './theme';

// The look on this screen: a person's own one, else the school's (AuthContext decides). Remembered on this device with its
// colours, so that the next visit and the login screen open in it at once.
const KEY = 'ss.look';
const FIRST = { look: DEFAULT_LOOK, colours: DEFAULT_COLOURS };

const stored = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    const complete = Object.keys(DEFAULT_COLOURS).every((k) => s.colours[k]); // a new version may have more shades
    return complete && sameLook(cleanLook(s.look), s.look) ? s : FIRST;
  } catch {
    return FIRST;
  }
};

// The code that works out colours is only loaded for a look other than the usual blue.
async function coloursOf(look) {
  if (sameLook(look, DEFAULT_LOOK)) return DEFAULT_COLOURS;
  return (await import('./colours')).makeColours(look);
}

// The new colours spread as a circle from where the finger was.
let circleNow = null;
function spread(change, at) {
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!at || calm || !document.startViewTransition) return change();
  const far = Math.hypot(Math.max(at.x, innerWidth - at.x), Math.max(at.y, innerHeight - at.y));
  const circle = (r) => `circle(${r}px at ${at.x}px ${at.y}px)`;
  document.documentElement.dataset.spread = '';
  const move = document.startViewTransition(() => flushSync(change));
  circleNow = move;
  // Meanwhile the browser shows pictures of the page, which hear no taps: a tap ends the circle and is passed on.
  const end = () => move.skipTransition();
  const passOn = ({ target, clientX, clientY }) =>
    target === document.documentElement &&
    document.elementFromPoint(clientX, clientY)?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX, clientY }));
  document.addEventListener('pointerdown', end);
  document.addEventListener('click', passOn);
  move.ready.then(
    () =>
      document.documentElement.animate(
        { clipPath: [circle(0), circle(far)] },
        { duration: 400, easing: 'cubic-bezier(0.2, 0, 0, 1)', pseudoElement: '::view-transition-new(root)' },
      ),
    () => {},
  );
  move.finished.finally(() => {
    if (circleNow === move) delete document.documentElement.dataset.spread;
    document.removeEventListener('pointerdown', end);
    setTimeout(() => document.removeEventListener('click', passOn), 500); // the finger that ended it is still down
  });
  return undefined;
}

const LookContext = createContext({ look: DEFAULT_LOOK, setLook: () => {} });

export function LookProvider({ children }) {
  const [shown, setShown] = useState(stored);
  // persist: false tries a look without remembering it. at: { x, y } where the new colours start.
  const last = useRef(0); // of several taps the last one counts, whichever is ready first
  const setLook = useCallback(async (wanted, { persist = true, at } = {}) => {
    const look = cleanLook(wanted);
    const turn = ++last.current;
    let colours;
    try {
      colours = await coloursOf(look);
    } catch {
      return; // no internet: the colours stay as they are, and come with the next visit
    }
    if (turn !== last.current) return;
    const next = { look, colours };
    if (persist) {
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* storage blocked: keep for this visit */
      }
    }
    spread(() => turn === last.current && setShown((now) => (sameLook(now.look, look) ? now : next)), at);
  }, []);
  const theme = useMemo(() => buildTheme(shown.colours, shown.look), [shown]);
  const value = useMemo(() => ({ look: shown.look, setLook }), [shown, setLook]);
  return (
    <LookContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </LookContext.Provider>
  );
}

export const useLook = () => useContext(LookContext);
