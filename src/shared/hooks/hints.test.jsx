import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import useHint from './useHint';
import useJustNow from './useJustNow';
import { install, installWay, watchInstall } from './useInstall';

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('a hint shows by itself three times, then only behind the “?”', () => {
  const visit = () => {
    const { result, unmount } = renderHook(() => useHint('attendance'));
    const [shown] = result.current;
    unmount();
    return shown;
  };
  expect([visit(), visit(), visit(), visit()]).toEqual([true, true, true, false]);
});

test('a hint that was closed does not come back', () => {
  const { result } = renderHook(() => useHint('attendance'));
  act(() => result.current[1]());
  expect(result.current[0]).toBe(false);
  expect(renderHook(() => useHint('attendance')).result.current[0]).toBe(false);
});

test('“saved” is said for a moment, and again from the start after another save', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => useJustNow(1000));
  act(() => result.current[1]('Saved'));
  act(() => void vi.advanceTimersByTime(800));
  act(() => result.current[1]('Saved'));
  act(() => void vi.advanceTimersByTime(800));
  expect(result.current[0]).toBe('Saved');
  act(() => void vi.advanceTimersByTime(300));
  expect(result.current[0]).toBeNull();
});

test('how the app gets on the phone: by our button, the Share button, the browser menu, or not at all', async () => {
  const phone = (userAgent, queries) => {
    vi.stubGlobal('navigator', { userAgent, maxTouchPoints: 5 });
    vi.stubGlobal('matchMedia', (q) => ({ matches: queries.includes(q) }));
  };
  phone('Mozilla/5.0 (Linux; Android 10)', ['(pointer: coarse)']);
  expect(installWay()).toBe('menu');
  phone('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)', ['(pointer: coarse)']);
  expect(installWay()).toBe('share');
  phone('Mozilla/5.0 (X11; Linux)', []);
  expect(installWay()).toBeNull();
  phone('Mozilla/5.0 (Linux; Android 10)', ['(pointer: coarse)', '(display-mode: standalone)']);
  expect(installWay()).toBeNull(); // it is the installed app

  phone('Mozilla/5.0 (Linux; Android 10)', ['(pointer: coarse)']);
  watchInstall();
  const offer = (outcome) => {
    const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: vi.fn(), userChoice: Promise.resolve({ outcome }) });
    window.dispatchEvent(e);
    return e;
  };
  const first = offer('dismissed');
  expect(first.defaultPrevented).toBe(true);
  expect(installWay()).toBe('button');
  await install();
  expect(first.prompt).toHaveBeenCalled();
  expect(installWay()).toBe('menu'); // an offer works once
  offer('accepted');
  await install();
  expect(installWay()).toBeNull();
});
