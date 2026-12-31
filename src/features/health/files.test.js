import { describe, expect, it, vi } from 'vitest';
import { isPdf, prepare, sendAll } from './files';

vi.mock('browser-image-compression', () => ({ default: vi.fn(async () => new File(['small'], 'x.jpg', { type: 'image/jpeg' })) }));
const file = (name, type, size = 10) => new File([new Uint8Array(size)], name, { type });

describe('files of a check-up', () => {
  it('knows a PDF also when the phone does not say what it is', () => {
    expect([isPdf(file('a.pdf', 'application/pdf')), isPdf(file('Report.PDF', '')), isPdf(file('a.jpg', 'image/jpeg'))]).toEqual([true, true, false]);
  });
  it('makes photos small, leaves PDFs, refuses what is too large', async () => {
    expect((await prepare(file('a.jpg', 'image/jpeg', 5000))).file.size).toBe(5);
    const pdf = file('a.pdf', 'application/pdf', 5000);
    expect((await prepare(pdf)).file).toBe(pdf);
    expect(await prepare(file('a.pdf', 'application/pdf', 9 * 1024 * 1024))).toEqual({ problem: 'FILE_TOO_LARGE' });
  });
  it('goes on after one that fails, and names it', async () => {
    const send = vi.fn(async (x) => {
      if (x === 'b') throw new Error('no internet');
    });
    const { failed, error } = await sendAll(['a', 'b', 'c'], send);
    expect([send.mock.calls.length, failed, error.message]).toEqual([3, ['b'], 'no internet']);
  });
});
