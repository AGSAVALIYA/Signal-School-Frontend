import { createContext, useCallback, useContext, useMemo, useState } from 'react';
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
    return s?.colours?.onPrimaryContainer && sameLook(cleanLook(s.look), s.look) ? s : FIRST;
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
function spread(change, at) {
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!at || calm || !document.startViewTransition) return change();
  const far = Math.hypot(Math.max(at.x, innerWidth - at.x), Math.max(at.y, innerHeight - at.y));
  const circle = (r) => `circle(${r}px at ${at.x}px ${at.y}px)`;
  document.documentElement.dataset.spread = '';
  const move = document.startViewTransition(change);
  move.ready.then(
    () =>
      document.documentElement.animate(
        { clipPath: [circle(0), circle(far)] },
        { duration: 450, easing: 'cubic-bezier(0.2, 0, 0, 1)', pseudoElement: '::view-transition-new(root)' },
      ),
    () => {},
  );
  move.finished.finally(() => delete document.documentElement.dataset.spread);
  return undefined;
}

const LookContext = createContext({ look: DEFAULT_LOOK, setLook: () => {} });

export function LookProvider({ children }) {
  const [shown, setShown] = useState(stored);
  // persist: false tries a look without remembering it. at: { x, y } where the new colours start.
  const setLook = useCallback(async (wanted, { persist = true, at } = {}) => {
    const look = cleanLook(wanted);
    let colours;
    try {
      colours = await coloursOf(look);
    } catch {
      return; // no internet: the colours stay as they are, and come with the next visit
    }
    const next = { look, colours };
    if (persist) {
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* storage blocked: keep for this visit */
      }
    }
    spread(() => setShown((now) => (sameLook(now.look, look) ? now : next)), at);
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
