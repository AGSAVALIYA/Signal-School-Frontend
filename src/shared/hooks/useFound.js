import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { still } from '../motion/motion';

// "Here it is": a link with `state={{ find: 'weekly-offs' }}` opens a page and brings the element with data-find="weekly-offs" into
// sight, which lights up for a moment. Used once, in the layout; the search leads to every place of the app this way.
//   find: ['strong', 'own-colours'] looks for the second one when the first is not there.
const LONGEST = 5000; // the page may still be loading
const SHOWN = 2600; // as long as the light in styles.css
// What can take the cursor inside of it. No plain button: a second Enter by somebody in a hurry would press it.
const FIELD = 'input:not([type=hidden], [type=file]), textarea, select, a[href], [role=combobox], [role=radio]';

const visible = (el) => el.getClientRects().length > 0;
const element = (name) => [...document.querySelectorAll(`main [data-find="${CSS.escape(name)}"]`)].find(visible);

function centre(el, behavior) {
  // What is higher than the screen is shown from its beginning.
  el.scrollIntoView({ block: el.offsetHeight > window.innerHeight * 0.6 ? 'start' : 'center', behavior });
}

// Lights `el` up and returns how to put the light out.
function light(el) {
  // In a table the whole line: its first cell draws the ring as long as the line is.
  const line = el.closest('tr');
  const lit = line?.cells[0] ?? el;
  if (line) lit.style.setProperty('--ring-end', `${lit.offsetWidth - line.offsetWidth}px`);
  // The ring follows the corners of what it stands around; what is clipped (a row of a list) gets it on the inside.
  const corner = (x) => parseFloat(getComputedStyle(x).borderTopLeftRadius) || 0;
  const clipped = Boolean(line) || [el, el.parentElement].some((x) => getComputedStyle(x).overflowX !== 'visible');
  const round = corner(el) || (el.children.length === 1 ? corner(el.firstElementChild) : 0) || (clipped ? 4 : 14);
  lit.style.setProperty('--ring-out', clipped ? '0px' : '-7px');
  lit.style.setProperty('--ring-round', `${clipped ? round : round + 7}px`);
  lit.dataset.found = '';
  return () => delete lit.dataset.found;
}

// The cursor goes to its first field, or to itself.
function takeCursor(el) {
  const own = el.matches(`button, ${FIELD}`);
  const field = own ? el : [...el.querySelectorAll(FIELD)].find((x) => x.tabIndex >= 0 && !x.disabled && visible(x));
  if (!field) el.tabIndex = -1;
  (field ?? el).focus({ preventScroll: true });
}

let hunt = null;
function stop() {
  if (!hunt) return;
  clearInterval(hunt.timer);
  hunt.quiet.abort();
  hunt = null;
}
function start(names, path) {
  stop();
  const quiet = new AbortController();
  const began = performance.now();
  const look = () => {
    const since = performance.now() - began;
    const el = names
      .slice(0, since > 1200 ? undefined : 1)
      .map(element)
      .find(Boolean);
    if (!el && since < LONGEST) return;
    stop();
    if (!el) return;
    centre(el, still() ? 'auto' : 'smooth');
    takeCursor(el);
    setTimeout(light(el), SHOWN);
    // What loads above it afterwards may push it away again.
    setTimeout(() => {
      const { top, bottom } = el.getBoundingClientRect();
      if (el.isConnected && (bottom < 60 || top > window.innerHeight - 60)) centre(el, 'auto');
    }, 900);
  };
  hunt = { path, quiet, timer: setInterval(look, 80) };
  // Whoever goes on by themselves meanwhile is left alone.
  for (const kind of ['pointerdown', 'wheel', 'touchstart']) window.addEventListener(kind, stop, { passive: true, signal: quiet.signal });
}

export default function useFound() {
  const { state, key, pathname } = useLocation();
  const type = useNavigationType();
  const find = type === 'POP' ? null : state?.find; // going back returns to where one was
  useEffect(() => {
    if (find) start([find].flat(), pathname);
    // The same page tidies up its address: go on looking.
    else if (hunt && hunt.path !== pathname) stop();
  }, [find, key, pathname]);
  useEffect(() => stop, []);
}
