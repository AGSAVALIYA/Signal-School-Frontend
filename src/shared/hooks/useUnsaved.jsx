import { useCallback, useEffect, useId, useRef } from 'react';
import { useBlocker } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useConfirm } from './useConfirm';

// Work that is not saved yet, registered by the screens that have it: id → what to do when the person gives it up.
const unsaved = new Map();

// Whatever lies open over the page: a dialog, a question, a menu, the open list of a field, "More".
const openLayer = () => [...document.querySelectorAll('.MuiModal-root:not([aria-hidden=true])')].at(-1);
// Escape is the one key that closes all of them, each in its own way (a form with typed text asks first).
const closeLayer = (layer) => layer.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));

// Would a reload lose something that this person is doing?
export const isBusy = () => unsaved.size > 0 || Boolean(openLayer());

// The person agreed to lose it and the screen is about to go: LeaveGuard must not ask again.
export function discardUnsaved() {
  unsaved.forEach((onDiscard) => onDiscard?.());
  unsaved.clear();
}

// The browser asks before a reload or a closed tab loses what is typed (its own words).
export function useWarnOnReload(isUnsaved) {
  useEffect(() => {
    if (!isUnsaved) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isUnsaved]);
}

// Asks before a screen's unsaved work is lost: closing the tab, following a link, choosing another class or date.
// `onDiscard`: forget a copy that is kept somewhere (stable, or it is registered again at every render).
export function useUnsaved(isUnsaved, onDiscard) {
  const id = useId();
  useWarnOnReload(isUnsaved);
  useEffect(() => {
    if (!isUnsaved) return undefined;
    unsaved.set(id, onDiscard);
    return () => void unsaved.delete(id);
  }, [isUnsaved, onDiscard, id]);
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

// Mounted once, inside the router. The phone's Back button closes what lies over the page, as in every phone app; only
// then it leaves the page.
export function LeaveGuard() {
  const mayLeave = useMayLeave();
  const question = useRef(0); // the latest one: an answer to an earlier one no longer counts
  const blocker = useBlocker(({ currentLocation: a, nextLocation: b, historyAction }) => {
    if (historyAction === 'POP' && openLayer()) return true;
    return unsaved.size > 0 && (a.pathname !== b.pathname || a.search !== b.search);
  });
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    question.current += 1;
    const asked = question.current;
    const layer = openLayer();
    if (layer) {
      blocker.reset();
      closeLayer(layer);
    } else
      mayLeave(true).then((ok) => {
        if (asked !== question.current) return;
        if (!ok) return blocker.reset();
        discardUnsaved();
        return blocker.proceed();
      });
  }, [blocker, mayLeave]);
  return null;
}
