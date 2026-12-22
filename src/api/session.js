// Session state readable outside React (API client) with a tiny subscribe API for React.
const KEY = 'ss.session';
// The opened academic year belongs to this tab and this visit: it survives a reload, but whoever starts the app anew is in
// the current year, and two tabs can show two years.
const YEAR = 'ss.year';
const listeners = new Set();

const read = () => {
  const kept = { yearId: null };
  try {
    Object.assign(kept, JSON.parse(localStorage.getItem(KEY)));
    kept.yearId = Number(sessionStorage.getItem(YEAR)) || null;
  } catch {
    /* storage unavailable or damaged */
  }
  return kept;
};

let state = read();

const keepYear = () => (state.yearId ? sessionStorage.setItem(YEAR, state.yearId) : sessionStorage.removeItem(YEAR));

const save = () => {
  const { yearId: _, ...rest } = state;
  try {
    localStorage.setItem(KEY, JSON.stringify(rest));
    keepYear();
  } catch {
    /* storage unavailable: keep in memory */
  }
};

const emit = () => listeners.forEach((l) => l(state));

// Another tab logged in, refreshed tokens or logged out: follow it, so tabs never fight over refresh tokens.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    const { schoolId, userId } = state;
    state = read();
    if (state.schoolId !== schoolId || state.userId !== userId) {
      state.yearId = null; // a year of the other school
      keepYear();
    }
    emit();
  });
}

export const session = {
  get: () => state,
  set(patch) {
    state = { ...state, ...patch };
    save();
    emit();
  },
  clear(reason) {
    const { language } = state;
    state = { language, logoutReason: reason || null };
    save();
    emit();
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
