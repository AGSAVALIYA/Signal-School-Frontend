import { beforeEach, describe, expect, it, vi } from 'vitest';

// In-memory IndexedDB stand-in and a controllable API.
const store = new Map();
vi.mock('idb-keyval', () => ({
  get: async (k) => store.get(k),
  set: async (k, v) => void store.set(k, v),
  update: async (k, fn) => void store.set(k, fn(store.get(k))),
}));
const put = vi.fn();
vi.mock('../../api/client', () => ({ api: { put: (...a) => put(...a) } }));
let user = { userId: 1, schoolId: 7, accessToken: 'x' };
vi.mock('../../api/session', () => ({ session: { get: () => user, subscribe: () => {} } }));

const q = await import('./offlineQueue');
const item = (sectionId, date = '2026-10-01') => ({ sectionId, date, rows: [{ studentId: 1, status: 'P' }], clientMarkedAt: '2026-10-01T09:00:00Z' });
const err = (code, status = 400) => Object.assign(new Error(code), { code, status });

describe('offline attendance queue', () => {
  beforeEach(() => {
    store.clear();
    put.mockReset();
    user = { userId: 1, schoolId: 7, accessToken: 'x' };
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
  });

  it('keeps one entry per class and date (the newest)', async () => {
    await q.enqueue(item(1));
    await q.enqueue({ ...item(1), rows: [{ studentId: 1, status: 'A' }] });
    await q.enqueue(item(2));
    expect(store.get('attendance-queue').map((i) => i.sectionId)).toEqual([1, 2]);
    expect(store.get('attendance-queue')[0].rows[0].status).toBe('A');
  });

  it('uploads everything when the server accepts', async () => {
    put.mockResolvedValue({});
    await q.enqueue(item(1));
    await q.enqueue(item(2));
    await q.flush();
    expect(put).toHaveBeenCalledTimes(2);
    expect(store.get('attendance-queue')).toEqual([]);
  });

  it('keeps items while the problem is temporary (no network, logged out, server error)', async () => {
    for (const e of [err('NETWORK', 0), err('SESSION_EXPIRED', 401), err('INTERNAL', 500)]) {
      put.mockRejectedValueOnce(e);
      await q.enqueue(item(1));
      await q.flush();
      expect(store.get('attendance-queue')).toHaveLength(1);
    }
    expect(store.get('attendance-failed') || []).toEqual([]);
  });

  it('moves a definite refusal to the failed list so the teacher is told', async () => {
    put.mockRejectedValueOnce(err('ATTENDANCE_LOCKED', 423)).mockResolvedValueOnce({});
    await q.enqueue(item(1));
    await q.enqueue(item(2));
    await q.flush();
    expect(store.get('attendance-queue')).toEqual([]);
    expect(store.get('attendance-failed')).toEqual([expect.objectContaining({ sectionId: 1, code: 'ATTENDANCE_LOCKED' })]);
    await q.dismissFailures();
    expect(store.get('attendance-failed')).toEqual([]);
  });

  it('clearQueue forgets everything (logout on a shared phone)', async () => {
    await q.enqueue(item(1));
    const cleared = q.clearQueue();
    user = {}; // the session ends without waiting for the phone's storage
    await cleared;
    expect(store.get('attendance-queue')).toEqual([]);
  });

  it('a sheet saved again while the old one uploads is not lost', async () => {
    const newer = { ...item(1), rows: [{ studentId: 1, status: 'A' }], clientMarkedAt: '2026-10-01T09:05:00Z' };
    put.mockImplementationOnce(() => q.enqueue(newer));
    await q.enqueue(item(1));
    await q.flush();
    expect(store.get('attendance-queue')).toEqual([expect.objectContaining({ clientMarkedAt: newer.clientMarkedAt })]);
    put.mockResolvedValueOnce({});
    await q.flush();
    expect(put.mock.calls[1][1].rows[0].status).toBe('A');
    expect(store.get('attendance-queue')).toEqual([]);
  });

  it('never sends or deletes the attendance of another teacher on a shared phone', async () => {
    await q.enqueue(item(1));
    user = { userId: 2, schoolId: 7, accessToken: 'y' };
    await q.flush();
    await q.clearQueue();
    expect(put).not.toHaveBeenCalled();
    expect(store.get('attendance-queue')).toHaveLength(1);
    user = { userId: 1, schoolId: 7, accessToken: 'x' };
    put.mockResolvedValueOnce({});
    await q.flush();
    expect(store.get('attendance-queue')).toEqual([]);
  });

  it('a problem with one sheet does not hold up the others', async () => {
    put.mockRejectedValueOnce(err('INTERNAL', 500)).mockResolvedValueOnce({});
    await q.enqueue(item(1));
    await q.enqueue(item(2));
    await q.flush();
    expect(store.get('attendance-queue').map((i) => i.sectionId)).toEqual([1]);
  });

  it('forgets a waiting sheet once it is saved online, and tells when the phone cannot store one', async () => {
    await q.enqueue(item(1));
    await q.forget({ sectionId: '1', date: '2026-10-01' });
    expect(store.get('attendance-queue')).toEqual([]);
    store.set = () => {
      throw new Error('QuotaExceeded');
    };
    await expect(q.enqueue(item(2))).rejects.toThrow('QuotaExceeded');
    delete store.set;
  });
});
