import { useCallback, useEffect, useId, useRef } from 'react';
import { useBlocker } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useConfirm } from './useConfirm';

// Work that is not saved yet and open dialogs, registered by the screens that have them.
const unsaved = new Set();
const dialogs = [];

// Would a reload lose something that this person is doing?
export const isBusy = () => unsaved.size > 0 || dialogs.length > 0;

// The person agreed to lose it and the screen is about to go: LeaveGuard must not ask again.
export const discardUnsaved = () => unsaved.clear();

// Asks before a screen's unsaved work is lost: closing the tab, following a link, choosing another class or date.
export function useUnsaved(isUnsaved) {
  const id = useId();
  useEffect(() => {
    if (!isUnsaved) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    unsaved.add(id);
    window.addEventListener('beforeunload', warn);
    return () => {
      unsaved.delete(id);
      window.removeEventListener('beforeunload', warn);
    };
  }, [isUnsaved, id]);
}

// The phone's back button closes the open dialog (as in every phone app) instead of leaving the page behind it.
export function useBackCloses(onClose) {
  const latest = useRef(onClose);
  useEffect(() => {
    latest.current = onClose;
  });
  // Registered once: a dialog that signed off and on again at every render could be missing when Back is pressed.
  useEffect(() => {
    const close = () => latest.current();
    dialogs.push(close);
    return () => void dialogs.splice(dialogs.indexOf(close), 1);
  }, []);
}

// const mayLeave = useMayLeave(); if (await mayLeave()) … for changes that are not a navigation (another year).
export function useMayLeave() {
  const { t } = useTranslation();
  const confirm = useConfirm();
  return useCallback(
    async (force = false) =>
      (!force && !unsaved.size) ||
      confirm({
        title: t('common.unsavedTitle'),
        text: t('common.unsavedText'),
        confirmLabel: t('common.leaveUnsaved'),
        cancelLabel: t('common.stay'),
        danger: true,
      }),
    [confirm, t],
  );
}

// Mounted once, inside the router.
export function LeaveGuard() {
  const mayLeave = useMayLeave();
  const blocker = useBlocker(({ currentLocation: a, nextLocation: b, historyAction }) => {
    if (historyAction === 'POP' && dialogs.length) return true;
    return unsaved.size > 0 && (a.pathname !== b.pathname || a.search !== b.search);
  });
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (dialogs.length) {
      blocker.reset();
      dialogs.at(-1)();
    } else mayLeave(true).then((ok) => (ok ? blocker.proceed() : blocker.reset()));
  }, [blocker, mayLeave]);
  return null;
}
