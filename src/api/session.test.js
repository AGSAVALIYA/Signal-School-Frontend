import { beforeEach, expect, test, vi } from 'vitest';

const start = async () => {
  vi.resetModules();
  return (await import('./session')).session;
};
const otherTab = (kept) => {
  localStorage.setItem('ss.session', JSON.stringify(kept));
  window.dispatchEvent(new StorageEvent('storage', { key: 'ss.session' }));
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

test('an opened year survives a reload, but not starting the app anew', async () => {
  let session = await start();
  session.set({ userId: 1, schoolId: 2, yearId: 7 });
  session = await start();
  expect(session.get()).toMatchObject({ userId: 1, schoolId: 2, yearId: 7 });
  sessionStorage.clear(); // the app was closed
  session = await start();
  expect(session.get()).toMatchObject({ userId: 1, schoolId: 2, yearId: null });
});

test('a year chosen in an earlier version of the app is forgotten', async () => {
  localStorage.setItem('ss.session', JSON.stringify({ userId: 1, schoolId: 2, yearId: 7 }));
  expect((await start()).get().yearId).toBeNull();
});

test('new tokens from another tab keep the opened year; another school or logging out closes it', async () => {
  const session = await start();
  session.set({ userId: 1, schoolId: 2, yearId: 7, accessToken: 'a' });
  otherTab({ userId: 1, schoolId: 2, accessToken: 'b' });
  expect(session.get()).toMatchObject({ accessToken: 'b', yearId: 7 });
  otherTab({ userId: 1, schoolId: 3, accessToken: 'b' });
  expect(session.get()).toMatchObject({ schoolId: 3, yearId: null });
  expect(sessionStorage.getItem('ss.year')).toBeNull();
  session.set({ yearId: 9 });
  session.clear();
  expect(session.get().yearId).toBeUndefined();
  expect(sessionStorage.getItem('ss.year')).toBeNull();
});
