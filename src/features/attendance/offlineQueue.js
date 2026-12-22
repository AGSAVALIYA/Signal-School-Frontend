import { get, update } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import { api } from '../../api/client';
import { invalidate } from '../../api/queryClient';
import { session } from '../../api/session';

// Attendance saved without network waits here (IndexedDB) and uploads when the phone is online again.
// Items stay queued while the problem is temporary (no network, server down, logged out); only a definite
// refusal (e.g. the date is locked) moves an item to `failed`, which the app shows to the teacher.
// Phones are shared: every item belongs to the teacher who took it, and is shown to and sent by that teacher only.
const KEY = 'attendance-queue';
const FAILED_KEY = 'attendance-failed';
// Problems that concern every item: stop and try again later. Other server errors skip only that item for now.
const STOP = new Set(['NETWORK', 'RATE_LIMITED', 'UNAUTHENTICATED', 'SESSION_EXPIRED']);
const listeners = new Set();
let snapshot = { count: 0, items: [], failed: [] };

const me = () => session.get().userId ?? null;
const mine = (i) => (i.userId ?? null) === me();
const sameSheet = (a, b) => Number(a.sectionId) === Number(b.sectionId) && a.date === b.date;
const load = async (key) => (await get(key).catch(() => null)) || [];
// Read-change-write in one IndexedDB transaction, so two tabs (or a save during an upload) never undo each other.
const change = (key, fn) => update(key, (items) => fn(items || []));

const publish = async () => {
  const [items, failed] = await Promise.all([load(KEY), load(FAILED_KEY)]);
  snapshot = { count: items.filter(mine).length, items: items.filter(mine), failed: failed.filter(mine) };
  listeners.forEach((l) => l());
};

const put = (item) =>
  api.put(
    `/attendance/sections/${item.sectionId}/${item.date}`,
    { rows: item.rows, clientMarkedAt: item.clientMarkedAt },
    { headers: item.schoolId ? { 'X-School-Id': item.schoolId } : {} },
  );

// Rejects when the phone cannot store it (storage full or blocked): the teacher must know it is not kept.
export async function enqueue(item) {
  const entry = { ...item, userId: me(), schoolId: session.get().schoolId ?? null };
  await change(KEY, (items) => [...items.filter((i) => !(mine(i) && sameSheet(i, item))), entry]);
  await change(FAILED_KEY, (items) => items.filter((i) => !(mine(i) && sameSheet(i, item)))).catch(() => {});
  await publish();
}

// A sheet that was saved online replaces whatever was waiting for it.
export async function forget(sheet) {
  if (![...snapshot.items, ...snapshot.failed].some((i) => sameSheet(i, sheet))) return;
  const others = (items) => items.filter((i) => !(mine(i) && sameSheet(i, sheet)));
  await Promise.all([change(KEY, others), change(FAILED_KEY, others)]).catch(() => {});
  await publish();
}

let running = false;
export async function flush() {
  if (running || !navigator.onLine || !session.get().accessToken) return;
  running = true;
  let sent = 0;
  try {
    for (const item of (await load(KEY)).filter(mine)) {
      try {
        await put(item);
        sent += 1;
      } catch (err) {
        if (STOP.has(err.code)) break;
        if (err.status >= 500 || !err.status) continue;
        await change(FAILED_KEY, (items) => [...items.filter((i) => !(mine(i) && sameSheet(i, item))), { ...item, code: err.code }]).catch(() => {});
      }
      // Remove exactly what was sent: the teacher may have saved this sheet again in the meantime.
      await change(KEY, (items) => items.filter((i) => !(mine(i) && sameSheet(i, item) && i.clientMarkedAt === item.clientMarkedAt)));
      await publish();
    }
  } catch {
    /* phone storage failed: the next run tries again */
  } finally {
    running = false;
  }
  if (sent) invalidate(['/attendance', '/today', '/dashboard']);
}

export function startQueue() {
  publish();
  window.addEventListener('online', flush);
  setInterval(flush, 60000);
  // Another teacher logs in on this phone: show and send that teacher's items.
  let user = me();
  session.subscribe(() => {
    if (me() === user) return;
    user = me();
    publish().then(flush);
  });
  flush();
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useQueue = () => useSyncExternalStore(subscribe, () => snapshot);
export const useQueueCount = () => useQueue().count;
export const findQueued = (items, sheet) => items.find((i) => sameSheet(i, sheet));

export async function dismissFailures() {
  await change(FAILED_KEY, (items) => items.filter((i) => !mine(i))).catch(() => {});
  await publish();
}

// Logout: forget the queued and failed items of this user. Call it before the session is cleared; it need not be awaited.
export async function clearQueue() {
  const user = me();
  const others = (items) => items.filter((i) => (i.userId ?? null) !== user);
  await Promise.all([change(KEY, others), change(FAILED_KEY, others)].map((p) => p.catch(() => {})));
  await publish();
}
