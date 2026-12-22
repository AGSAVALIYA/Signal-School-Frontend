import { useCallback, useState } from 'react';

// Editable local copy of server data.
//   const [draft, setDraft, { touched, commit }] = useDraft(source, init)
// While the user has not touched it, the draft follows the server (a refetch, a save elsewhere). Once touched, a
// background refetch never overwrites it: call commit(saved) after a successful save to follow the server again.
// Give the component a `key` when the draft belongs to another thing (class, date, subject).
export default function useDraft(source, init = (x) => x) {
  const [state, setState] = useState(() => {
    const value = init(source);
    return { source, base: value, draft: value };
  });
  let current = state;
  if (state.source !== source) {
    // React's "adjust state during render" pattern, no effect needed.
    const value = init(source);
    current = { source, base: value, draft: state.draft === state.base ? value : state.draft };
    setState(current);
  }
  const setDraft = useCallback((next) => setState((s) => ({ ...s, draft: typeof next === 'function' ? next(s.draft) : next })), []);
  const commit = useCallback((saved) => setState((s) => ({ ...s, base: saved })), []);
  return [current.draft, setDraft, { touched: current.draft !== current.base, commit }];
}
