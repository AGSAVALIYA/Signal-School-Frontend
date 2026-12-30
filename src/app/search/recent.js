import { session } from '../../api/session';

// The last things opened from the search, on this device and only for the person who opened them. Kinds and ids, never names:
// ["students:12:health", "places:language"]. Logging out forgets them (AppLayout).
const PREFIX = 'ss.search.';
const MOST = 5;
const keyOf = () => `${PREFIX}${session.get().userId}.${session.get().schoolId}`;

export function recent() {
  try {
    const list = JSON.parse(localStorage.getItem(keyOf()));
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string').slice(0, MOST) : [];
  } catch {
    return [];
  }
}
export function remember(what) {
  try {
    localStorage.setItem(keyOf(), JSON.stringify([what, ...recent().filter((x) => x !== what)].slice(0, MOST)));
  } catch {
    /* storage blocked: the pages are offered as before */
  }
}
export function forgetRecent() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* storage blocked: nothing was kept */
  }
}
