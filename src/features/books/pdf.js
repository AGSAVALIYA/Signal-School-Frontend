import { api } from '../../api/client';

export const MAX_PAGES = 500;
export const PAGE_WIDTH = 1600;
const TALLEST = 4000; // a poster or a long strip must not ask for a canvas that a phone cannot make
const QUALITY = 0.82;
// pdf.js keeps what it has read of the file; after so much the file is opened anew.
const ENOUGH = 120 * 1024 * 1024;

const problem = (code, params) => Object.assign(new Error(code), { code, params });

// "std-5_marathi  (1).PDF" → "Std 5 marathi"; "2026-27" stays.
export function titleFrom(fileName) {
  const name = fileName
    .replace(/\.pdf$/i, '')
    .replace(/[_+]+/g, ' ')
    .replace(/-/g, (dash, i, all) => (/^\d-\d$/.test(all.slice(i - 1, i + 2)) ? dash : ' '))
    .replace(/\s*\(\d+\)\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return (name.charAt(0).toUpperCase() + name.slice(1)).slice(0, 120).trim();
}

const toBlob = (canvas, type) => new Promise((done) => canvas.toBlob(done, type, QUALITY));

// A browser that cannot write webp gives a png instead, which is many times larger: then a jpeg.
async function picture(canvas) {
  const webp = await toBlob(canvas, 'image/webp');
  return webp?.type === 'image/webp' ? webp : toBlob(canvas, 'image/jpeg');
}

const reason = (err) => problem(err?.name === 'PasswordException' ? 'pdfLocked' : 'pdfBroken');

// Opens a chosen PDF: { pages, id, page(n) → picture, close() }. Its problems have the codes of `books.form.problems`.
export async function openPdf(file) {
  let engine;
  try {
    engine = await import('./pdfEngine.js');
  } catch {
    throw problem('NETWORK');
  }
  let pdf = await engine.open(file).catch((err) => {
    throw reason(err);
  });
  const pages = pdf.doc.numPages;
  const [id] = pdf.doc.fingerprints;
  let closed = false;
  const close = () => {
    closed = true;
    return pdf.close();
  };
  if (pages > MAX_PAGES) {
    await close();
    throw problem('pdfTooLong', { max: MAX_PAGES, count: pages });
  }

  async function draw(n) {
    const page = await pdf.doc.getPage(n);
    const plain = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(PAGE_WIDTH / plain.width, TALLEST / plain.height) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    try {
      // 'print' also goes on when another tab is in front.
      await page.render({ canvas, viewport, intent: 'print' }).promise;
      const blob = await picture(canvas);
      if (!blob) throw new Error('no picture');
      return blob;
    } finally {
      canvas.width = 0;
      canvas.height = 0;
      page.cleanup();
    }
  }

  return {
    pages,
    id,
    close,
    async page(n) {
      try {
        if (pdf.read() > ENOUGH) {
          await pdf.close();
          pdf = await engine.open(file);
          if (closed) await pdf.close();
        }
        return await Promise.race([draw(n), pdf.failed]);
      } catch (err) {
        throw reason(err);
      }
    },
  };
}

const WAITS = [1000, 2000, 4000, 8000, 15000, 30000];
const PASSING = ['NETWORK', 'RATE_LIMITED'];
const STOPPED = 'STOPPED';
export const isStopped = (err) => err?.code === STOPPED;

const check = (signal) => {
  if (signal.aborted) throw problem(STOPPED);
};
const pause = (ms, signal) =>
  new Promise((done) => {
    const timer = setTimeout(done, ms);
    signal.addEventListener('abort', () => (clearTimeout(timer), done()), { once: true });
  });

// Tries again for a minute while the connection is away; `onWait(true)` while it does.
export async function patiently(work, { signal, onWait = () => {}, waits = WAITS }) {
  for (let i = 0; ; i += 1) {
    check(signal);
    try {
      const result = await work();
      if (i) onWait(false);
      check(signal);
      return result;
    } catch (err) {
      check(signal);
      if (i >= waits.length || !PASSING.includes(err.code)) throw err;
      onWait(true);
      await pause(waits[i], signal);
    }
  }
}

// Makes and sends the given pages, one after the other. onPage(n, blob) after each.
export async function sendPages(pdf, bookId, missing, { signal, onPage, onWait, waits }) {
  for (const n of missing) {
    check(signal);
    const blob = await pdf.page(n).catch((err) => {
      check(signal);
      throw err;
    });
    await patiently(
      () => {
        const body = new FormData();
        body.append('page', blob, `${n}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`);
        return api.put(`/books/${bookId}/pages/${n}`, body, { signal });
      },
      { signal, onWait, waits },
    );
    onPage(n, blob);
  }
}

// Which PDF an unfinished book was made from, remembered on this computer: two books must not be mixed.
const KEY = (bookId) => `ss.book.${bookId}`;
export function rememberPdf(bookId, id) {
  try {
    if (id) localStorage.setItem(KEY(bookId), id);
    else localStorage.removeItem(KEY(bookId));
  } catch {
    // storage is full or switched off: the number of pages is compared anyway
  }
}
const pdfOf = (bookId) => {
  try {
    return localStorage.getItem(KEY(bookId));
  } catch {
    return null;
  }
};

export const fits = (book, pdf) => book.pageCount === pdf.pages && [null, pdf.id].includes(pdfOf(book.id));

// The unfinished book that this PDF belongs to: known on this computer, or of the same name and length.
export function findUnfinished(books, pdf, title) {
  const open = books.filter((b) => !b.ready && b.mayEdit && fits(b, pdf));
  const same = (b) => b.title.trim().toLowerCase() === title.trim().toLowerCase();
  return open.find((b) => pdfOf(b.id) === pdf.id) ?? open.find(same);
}
