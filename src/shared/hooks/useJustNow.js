import { useCallback, useEffect, useState } from 'react';

// const [what, say] = useJustNow(); say('Saved') → `what` is 'Saved' for a moment, then null again.
export default function useJustNow(ms = 2500) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    if (!now) return undefined;
    const id = setTimeout(() => setNow(null), ms);
    return () => clearTimeout(id);
  }, [now, ms]);
  // Wrapped, so that saying the same again starts the time anew.
  const say = useCallback((what) => setNow(what ? { what } : null), []);
  return [now?.what ?? null, say];
}
