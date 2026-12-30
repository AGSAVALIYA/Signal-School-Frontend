import { useCallback, useEffect, useRef, useState } from 'react';
import { isBusy } from '../shared/hooks/useUnsaved';

// Registers the offline worker (src/worker/sw.js) and tells when a new version of the app lies ready on this phone.
// → { ready, look, change }: `look()` asks the server for a newer one, `change()` starts it (the page reloads).
export default function useNewVersion() {
  const registration = useRef(null);
  const asked = useRef(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!import.meta.env.PROD || !navigator.serviceWorker) return undefined;
    const sw = navigator.serviceWorker;
    let live = true;
    // Without a worker in charge this is the first visit: nothing is new.
    const waits = (reg) => live && sw.controller && reg.waiting && setReady(true);
    sw.register('/sw.js').then(
      (reg) => {
        if (!live || !reg) return; // left again, or a browser in which workers are switched off
        registration.current = reg;
        waits(reg);
        reg.addEventListener('updatefound', () => {
          const next = reg.installing;
          next?.addEventListener('statechange', () => next.state === 'installed' && waits(reg));
        });
      },
      () => {}, // private window, no storage: the app works, only not offline
    );
    // The new worker is in charge. When another tab asked for it, this one follows unless somebody is in the middle of work.
    const changed = () => {
      if (!asked.current && isBusy()) return;
      globalThis.location.reload();
    };
    const first = !sw.controller;
    if (!first) sw.addEventListener('controllerchange', changed, { once: true });
    return () => {
      live = false;
      sw.removeEventListener('controllerchange', changed);
    };
  }, []);

  const look = useCallback(() => registration.current?.update().catch(() => {}), []); // no internet: next time
  const change = useCallback(() => {
    asked.current = true;
    registration.current?.waiting?.postMessage('take over');
  }, []);
  return { ready, later: () => setReady(false), look, change };
}
