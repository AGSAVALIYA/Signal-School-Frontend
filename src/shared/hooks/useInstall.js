import { useSyncExternalStore } from 'react';

// Putting the app on the phone's home screen. There is no app store involved: the web app itself is installed, opens
// full screen, works without internet and updates itself.
let offer = null; // Chrome's offer to install, kept until the person taps our button
let installed = false;
const listeners = new Set();
const tell = () => listeners.forEach((l) => l());

// Called before the first render: Chrome makes its offer only once per visit.
export function watchInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // our own button instead of the browser's bar
    offer = e;
    tell();
  });
  window.addEventListener('appinstalled', () => {
    offer = null;
    installed = true;
    tell();
  });
}

const matches = (q) => Boolean(window.matchMedia?.(q)?.matches);
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// How this phone installs it: 'button' (one tap), 'share' (iPhone: through the Share button), 'menu' (other phones:
// through the browser's menu) or null (already the installed app, or a computer that does not offer it).
export function installWay() {
  if (installed || matches('(display-mode: standalone)') || navigator.standalone === true) return null;
  if (offer) return 'button';
  if (isApple()) return 'share';
  return matches('(pointer: coarse)') ? 'menu' : null;
}

export async function install() {
  const o = offer;
  if (!o) return;
  o.prompt();
  const { outcome } = await o.userChoice;
  // An offer works only once. After "no", Chrome makes a new one on a later visit.
  if (offer === o) offer = null;
  if (outcome === 'accepted') installed = true;
  tell();
}

export default function useInstall() {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, installWay);
}
