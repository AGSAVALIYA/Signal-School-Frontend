import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const sw = vi.hoisted(() => ({ waiting: false, update: vi.fn(), check: vi.fn(() => Promise.resolve()), busy: false }));
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: ({ onRegisteredSW }) => {
    onRegisteredSW('/sw.js', { update: sw.check });
    return { needRefresh: [sw.waiting, vi.fn()], updateServiceWorker: sw.update };
  },
}));
vi.mock('../shared/hooks/useUnsaved', () => ({ isBusy: () => sw.busy }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k) => k }) }));
const { default: UpdatePrompt } = await import('./UpdatePrompt');

const MINUTE = 60 * 1000;
const show = (hidden) => {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
};
const awayFor = (ms) => {
  show(true);
  vi.setSystemTime(Date.now() + ms);
  show(false);
};

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(sw, { waiting: false, busy: false });
  sw.update.mockClear();
  sw.check.mockClear();
});
afterEach(() => vi.useRealTimers());

test('a version that is waiting when the app opens is taken at once', () => {
  sw.waiting = true;
  render(<UpdatePrompt />);
  expect(sw.update).toHaveBeenCalledWith(true);
});

test('a version that comes while someone works only asks; it is taken when they come back after a while', () => {
  const { rerender } = render(<UpdatePrompt />);
  vi.setSystemTime(Date.now() + 10 * MINUTE);
  sw.waiting = true;
  rerender(<UpdatePrompt />);
  expect(screen.getByText('common.newVersion')).toBeInTheDocument();
  awayFor(1 * MINUTE); // the camera, a call
  expect(sw.update).not.toHaveBeenCalled();
  sw.busy = true; // typed something, not saved yet
  awayFor(10 * MINUTE);
  expect(sw.update).not.toHaveBeenCalled();
  sw.busy = false;
  awayFor(10 * MINUTE);
  expect(sw.update).toHaveBeenCalledWith(true);
});

test('looks for a new version every hour and on coming back', () => {
  render(<UpdatePrompt />);
  awayFor(10 * MINUTE);
  expect(sw.check).toHaveBeenCalledTimes(1);
  act(() => void vi.advanceTimersByTime(61 * MINUTE));
  expect(sw.check).toHaveBeenCalledTimes(2);
});
