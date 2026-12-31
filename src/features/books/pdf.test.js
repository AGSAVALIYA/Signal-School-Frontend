import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../api/client';
import { findUnfinished, fits, isStopped, patiently, rememberPdf, sendPages, titleFrom } from './pdf';

const fail = (code) => Object.assign(new Error(code), { code });
const waits = [1, 1];
const signal = () => new AbortController().signal;

describe('the title suggested for a book', () => {
  it.each([
    ['std-5_marathi  (1).PDF', 'Std 5 marathi'],
    ['Maths 2026-27.pdf', 'Maths 2026-27'],
    ['बालभारती_इयत्ता-१.pdf', 'बालभारती इयत्ता १'],
    ['-.pdf', ''],
  ])('%s', (file, title) => expect(titleFrom(file)).toBe(title));

  it('is never longer than its box', () => expect(titleFrom(`${'long '.repeat(60)}.pdf`).length).toBeLessThanOrEqual(120));
});

describe('a lost connection', () => {
  it('is waited out, and said while it lasts', async () => {
    const work = vi.fn().mockRejectedValueOnce(fail('NETWORK')).mockRejectedValueOnce(fail('RATE_LIMITED')).mockResolvedValue('there');
    const onWait = vi.fn();
    expect(await patiently(work, { signal: signal(), onWait, waits })).toBe('there');
    expect(onWait.mock.calls.flat()).toEqual([true, true, false]);
  });

  it('is given up after a while, and a refusal at once', async () => {
    const lost = vi.fn().mockRejectedValue(fail('NETWORK'));
    await expect(patiently(lost, { signal: signal(), waits })).rejects.toMatchObject({ code: 'NETWORK' });
    expect(lost).toHaveBeenCalledTimes(3);
    const refused = vi.fn().mockRejectedValue(fail('FORBIDDEN'));
    await expect(patiently(refused, { signal: signal(), waits })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(refused).toHaveBeenCalledTimes(1);
  });
});

describe('sending pages', () => {
  const pdf = { page: async (n) => new Blob([`page ${n}`], { type: 'image/webp' }) };
  afterEach(() => vi.restoreAllMocks());

  it('sends the missing ones in order, a lost one again', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValueOnce().mockRejectedValueOnce(fail('NETWORK')).mockResolvedValue();
    const made = [];
    await sendPages(pdf, 7, [2, 5], { signal: signal(), onPage: (n) => made.push(n), waits });
    expect(put.mock.calls.map(([url]) => url)).toEqual(['/books/7/pages/2', '/books/7/pages/5', '/books/7/pages/5']);
    expect(put.mock.calls[0][1].get('page').name).toBe('2.webp');
    expect(made).toEqual([2, 5]);
  });

  it('stops when asked to', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValue();
    const stop = new AbortController();
    const end = sendPages(pdf, 7, [1, 2, 3], { signal: stop.signal, onPage: () => stop.abort(), waits });
    expect(isStopped(await end.catch((err) => err))).toBe(true);
    expect(put).toHaveBeenCalledTimes(1);
  });
});

describe('an unfinished book', () => {
  const book = { id: 3, title: 'Marathi', pageCount: 40, ready: false, mayEdit: true };
  const pdf = { id: 'abc', pages: 40 };
  beforeEach(() => localStorage.clear());

  it('is found by its PDF, whatever it is called by now', () => {
    rememberPdf(3, 'abc');
    expect(findUnfinished([book], pdf, 'Something else')).toBe(book);
  });

  it('is found by name and length on another computer', () => {
    expect(findUnfinished([book], pdf, ' marathi')).toBe(book);
    expect(findUnfinished([book], pdf, 'Hindi')).toBeUndefined();
    expect(findUnfinished([{ ...book, ready: true }], pdf, 'Marathi')).toBeUndefined();
  });

  it('takes no pages of another PDF', () => {
    expect(fits(book, { ...pdf, pages: 41 })).toBe(false);
    rememberPdf(3, 'xyz');
    expect(fits(book, pdf)).toBe(false);
    rememberPdf(3, null);
    expect(fits(book, pdf)).toBe(true);
  });
});
