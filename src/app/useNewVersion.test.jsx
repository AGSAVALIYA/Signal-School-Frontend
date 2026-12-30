import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const busy = vi.hoisted(() => ({ now: false }));
vi.mock('../shared/hooks/useUnsaved', () => ({ isBusy: () => busy.now }));
const { default: useNewVersion } = await import('./useNewVersion');

let sw;
let reg;
const reload = vi.fn();
const start = async () => {
  const hook = renderHook(() => useNewVersion());
  await act(async () => {});
  return hook;
};
beforeEach(() => {
  reg = Object.assign(new EventTarget(), { waiting: null, installing: null, update: vi.fn(() => Promise.resolve()) });
  sw = Object.assign(new EventTarget(), { controller: {}, register: vi.fn(() => Promise.resolve(reg)) });
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: sw });
  vi.stubEnv('PROD', true);
  vi.stubGlobal('location', { reload });
  reload.mockClear();
  busy.now = false;
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  delete navigator.serviceWorker;
});

const arrives = () => {
  const next = Object.assign(new EventTarget(), { state: 'installing', postMessage: vi.fn() });
  reg.installing = next;
  act(() => void reg.dispatchEvent(new Event('updatefound')));
  Object.assign(next, { state: 'installed' });
  reg.waiting = next;
  act(() => void next.dispatchEvent(new Event('statechange')));
  return next;
};

test('the first visit has nothing new, a later version is announced and starts when it is asked for', async () => {
  sw.controller = null;
  const first = await start();
  arrives();
  expect(first.result.current.ready).toBe(false);
  first.unmount();

  sw.controller = {};
  reg.waiting = null;
  const { result } = await start();
  expect(result.current.ready).toBe(false);
  const next = arrives();
  expect(result.current.ready).toBe(true);
  act(() => result.current.change());
  expect(next.postMessage).toHaveBeenCalledWith('take over');
  expect(reload).not.toHaveBeenCalled();
  sw.dispatchEvent(new Event('controllerchange'));
  expect(reload).toHaveBeenCalledTimes(1);
});

test('a version that waited since the last time is announced at once', async () => {
  reg.waiting = { postMessage: vi.fn() };
  expect((await start()).result.current.ready).toBe(true);
});

test('another tab changed the version: this one follows, but not over unsaved work', async () => {
  const { unmount } = await start();
  sw.dispatchEvent(new Event('controllerchange'));
  expect(reload).toHaveBeenCalledTimes(1);
  unmount();
  reload.mockClear();
  busy.now = true;
  await start();
  sw.dispatchEvent(new Event('controllerchange'));
  expect(reload).not.toHaveBeenCalled();
});

test('no worker in a private window or while developing', async () => {
  sw.register.mockImplementation(() => Promise.reject(new Error('no storage')));
  expect((await start()).result.current.ready).toBe(false);
  vi.stubEnv('PROD', false);
  sw.register.mockClear();
  await start();
  expect(sw.register).not.toHaveBeenCalled();
});
