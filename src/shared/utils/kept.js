import { session } from '../../api/session';

// What was typed or tapped and not saved yet, kept for this tab only (sessionStorage). A cheap phone drops a page from its
// memory when a call comes in, and a session may end while somebody types: they find their work as it was, once they are
// back. Each person finds only their own; logging out forgets it. Keep ids and values, never names.
const PREFIX = 'ss.kept.';
const keyOf = (name) => `${PREFIX}${session.get().userId}.${name}`;

export const kept = {
  get(name) {
    try {
      return JSON.parse(sessionStorage.getItem(keyOf(name)));
    } catch {
      return null;
    }
  },
  set(name, value) {
    try {
      if (value) sessionStorage.setItem(keyOf(name), JSON.stringify(value));
      else sessionStorage.removeItem(keyOf(name));
    } catch {
      /* storage blocked: it lives as long as the page */
    }
  },
};

export function clearKept() {
  try {
    Object.keys(sessionStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => sessionStorage.removeItem(k));
  } catch {
    /* storage blocked: nothing was kept */
  }
}
