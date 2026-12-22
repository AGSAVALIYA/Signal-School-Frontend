// Movement in the app: a button opens into the page or the dialog behind it, so that people see where they went and how
// to get back. Three rules keep it pleasant on cheap phones:
//  1. only `transform` and `opacity` move. The graphics chip draws those by itself, so the movement stays smooth while
//     the page behind it is still being built;
//  2. nothing waits for a movement. It lies over the page, taps go through it, and it is gone within 0.4 s;
//  3. a phone that is set to "remove animations" (also most battery savers) gets none.
const EASE = 'cubic-bezier(0.2, 0, 0, 1)';
const OPEN = 260;
const CLOSE = 180;
const FADE = 110;
// A page or dialog that opens later than this was not opened by that tap.
const FRESH = 1000;
const OVER_PAGE = 9; // under the app bar and the bottom bar
const OVER_DIALOG = 1301;

const calm = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)');
export const still = () => Boolean(calm?.matches) || !Element.prototype.animate;

const screenRect = () => ({ left: 0, top: 0, width: window.innerWidth, height: window.innerHeight });
const place = (from, to) =>
  `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${Math.max(from.width / to.width, 0.01)}, ${Math.max(from.height / to.height, 0.01)})`;

// The colour someone sees behind an element: its own, or that of the card it lies on.
function colourOf(el) {
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor;
    if (c && c !== 'transparent' && !/, 0\)$/.test(c)) return c;
  }
  return getComputedStyle(document.body).backgroundColor;
}

// --- What was tapped last -------------------------------------------------------------------------------------------
let tap = null;
const freshTap = () => (tap && performance.now() - tap.at < FRESH && tap.rect.width ? tap : null);

// A small bounce under the finger, e.g. on P / A / L.
export const pop = (el) =>
  !still() &&
  el?.animate([{ transform: 'scale(.88)' }, { transform: 'scale(1.07)', offset: 0.55 }, { transform: 'none' }], { duration: 230, easing: 'ease-out' });

export function watchTaps() {
  const seen = (e) => {
    const el = e.target.closest?.('a, button, [role="button"], [role="menuitem"]');
    if (!el || still()) return;
    if (el.matches('.pick, .MuiToggleButton-root')) pop(el);
    tap = { el, at: performance.now(), rect: el.getBoundingClientRect(), colour: colourOf(el), inBar: Boolean(el.closest('nav')) };
  };
  document.addEventListener('click', seen, true);
}

// --- The surface that grows -----------------------------------------------------------------------------------------
// It is laid out at its final size and only scaled, so the browser never has to measure or paint it again.
// Every layer has one plain colour and at most one animation of each kind: only then the graphics chip does it alone.
function surface({ box, colour, into, zIndex, radius = 0 }) {
  const el = document.createElement('div');
  el.className = 'grow';
  el.setAttribute('aria-hidden', 'true');
  Object.assign(el.style, {
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    borderRadius: radius ? `${radius}px` : '',
    zIndex,
  });
  const layer = (background, options) => {
    const inner = document.createElement('div');
    inner.style.background = background;
    el.append(inner);
    if (options) inner.animate([{ opacity: 0 }, { opacity: 1 }], { fill: 'both', ...options });
  };
  // The first moment is see-through, which hides that a stretched surface has other corners than the button.
  layer(colour, into && { duration: 60 });
  if (into) layer(into, { duration: OPEN * 0.6, delay: OPEN * 0.1 });
  document.body.append(el);
  return el;
}

// From the tapped button to the final size.
const grow = (el, from, box) => el.animate([{ transform: place(from, box) }, { transform: 'none' }], { duration: OPEN, easing: EASE, fill: 'both' });

const leave = (el, delay = 0) => {
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE, delay, fill: 'both' }).onfinish = () => el.remove();
};

// --- Pages ----------------------------------------------------------------------------------------------------------
let opening = null; // the surface over a page that is on its way
let arriving = null; // what to do when the page is there: 'fade' or { back }
let page = null; // the element that holds the page
let dim = null; // the old page pales while the next one takes a moment: the tap was heard
let nativeBack = false; // the phone already showed its own movement for this "back"
const openedFrom = new Map(); // history entry → the button that opened it

const pageColour = () => getComputedStyle(document.body).backgroundColor;

function endOpening() {
  dim?.cancel();
  dim = null;
  if (!opening) return;
  clearTimeout(opening.timer);
  opening.el.remove();
  opening = null;
}

function pale() {
  dim = page?.animate([{ opacity: 1 }, { opacity: 0.4 }], { duration: 150, delay: 80, fill: 'forwards' });
}

// Starts at the tap, before the page is built: on a slow phone or network the answer to the tap is there at once.
function pageLeaves({ action, key, from, back }) {
  endOpening();
  arriving = null;
  if (still() || action === 'REPLACE') return;
  if (action === 'POP') {
    if (nativeBack) return;
    arriving = { back: back && openedFrom.get(from) };
    pale();
    return;
  }
  const source = freshTap();
  if (!source || source.inBar) {
    arriving = 'fade';
    pale();
    return;
  }
  openedFrom.set(key, { rect: source.rect, colour: source.colour });
  const box = screenRect();
  const el = surface({ box, colour: source.colour, into: pageColour(), zIndex: OVER_PAGE });
  el.classList.add('grow-page'); // shows a spinner when the page takes long
  grow(el, source.rect, box);
  // A page that never comes (no internet) must not leave the screen empty.
  opening = { el, at: performance.now(), timer: setTimeout(endOpening, 10000) };
}

// The new page is on the screen (called by the layout, before the browser paints it).
export function pageArrived(content) {
  page = content;
  dim?.cancel();
  dim = null;
  if (opening) {
    const { el, at, timer } = opening;
    clearTimeout(timer);
    opening = null;
    const covered = Math.max(0, OPEN * 0.7 - (performance.now() - at));
    // A page that is there at once waits under the surface: seen before it, it would come, go and come again.
    if (covered) content?.animate([{ opacity: 0 }, { opacity: 0 }], { duration: covered });
    leave(el, covered);
  } else if (arriving?.back) {
    // Back: the page folds into the button it came from.
    const { rect, colour } = arriving.back;
    const box = screenRect();
    const el = surface({ box, colour: pageColour(), into: colour, zIndex: OVER_PAGE });
    el.animate([{ transform: 'none' }, { transform: place(rect, box) }], { duration: CLOSE, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'both' });
    leave(el, CLOSE - FADE);
  } else if (arriving) {
    content?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
  }
  arriving = null;
}

export function watchPages(router) {
  window.addEventListener('popstate', (e) => (nativeBack = Boolean(e.hasUAVisualTransition)), true);
  const index = () => window.history.state?.idx ?? 0;
  let last = { path: router.state.location.pathname, key: router.state.location.key, idx: index() };
  router.subscribe(({ location, historyAction }) => {
    if (location.key === last.key && location.pathname === last.path) return;
    const now = { path: location.pathname, key: location.key, idx: index() };
    if (now.path !== last.path) pageLeaves({ action: historyAction, key: now.key, from: last.key, back: now.idx < last.idx });
    last = now;
  });
}

// --- Dialogs --------------------------------------------------------------------------------------------------------
const dialogFrom = new WeakMap();

export function dialogOpens(paper) {
  if (still() || !paper) return;
  const source = freshTap();
  if (!source) {
    paper.animate(
      [
        { opacity: 0, transform: 'scale(.94)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 180, easing: EASE },
    );
    return;
  }
  dialogFrom.set(paper, source);
  const box = paper.getBoundingClientRect();
  const style = getComputedStyle(paper);
  const el = surface({ box, colour: source.colour, into: style.backgroundColor, zIndex: OVER_DIALOG, radius: parseFloat(style.borderRadius) || 0 });
  grow(el, source.rect, box);
  // The dialog itself appears under the surface once that covers it.
  paper.animate([{ opacity: 0 }, { opacity: 0, offset: 0.65 }, { opacity: 1, offset: 0.7 }, { opacity: 1 }], { duration: OPEN });
  leave(el, OPEN * 0.7);
}

// A dialog that fades out by itself (see GrowDialog) draws back a little meanwhile.
export const dialogFades = (paper) => !still() && paper?.animate([{ transform: 'none' }, { transform: 'scale(.94)' }], { duration: 130, fill: 'forwards' });

// Measured while the dialog is still there; plays once it is gone. Only an empty surface shrinks, never a copy of the
// form, so nothing on the page exists twice.
export function dialogCloses(paper) {
  if (still() || !paper) return undefined;
  const box = paper.getBoundingClientRect();
  const { backgroundColor: colour, borderRadius } = getComputedStyle(paper);
  const source = dialogFrom.get(paper);
  return () => {
    if (paper.isConnected) return;
    const shade = surface({ box: screenRect(), colour: 'rgba(0, 0, 0, 0.5)', zIndex: OVER_DIALOG });
    leave(shade);
    const el = surface({ box, colour, zIndex: OVER_DIALOG, radius: parseFloat(borderRadius) || 0 });
    const to = source?.el.isConnected && source.el.getBoundingClientRect();
    el.animate([{ transform: 'none' }, { transform: to && to.width ? place(to, box) : 'scale(.94)' }], {
      duration: CLOSE,
      easing: 'cubic-bezier(0.4, 0, 0.6, 1)',
      fill: 'both',
    });
    leave(el, CLOSE - FADE);
  };
}
