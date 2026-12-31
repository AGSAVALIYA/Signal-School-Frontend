import { useSyncExternalStore } from 'react';
import { createStore, get, set } from 'idb-keyval';
import { http } from '../../api/client';

// The pages of the books on this phone. A page is asked for once: it stays here, so that nobody pays for it twice and a book
// that was read opens without internet. "Available offline" gets the pages that are still missing. The copies are locked: the
// key is one that the browser never gives out, so the files are of no use outside this app. Books are not about
// children, so they stay after a logout; which books somebody may open, the server's list says.
const NAME = 'books';
const MOST = 240; // pages of books that nobody asked to keep; the oldest go first
export const canKeep = typeof caches !== 'undefined'; // not on a plain http address
const addressOf = (id, n, size) => new URL(`/kept-books/${id}/${size}/${n}`, window.location.origin).href;
const KEPT = 'kept-books';

function readKept() {
  try {
    return JSON.parse(localStorage.getItem(KEPT)) || [];
  } catch {
    return [];
  }
}
// What the screens show: which books are kept, and how far a download is. { kept: [id], busy: { id: { done, total } } }
let state = { kept: readKept(), busy: {} };
const listeners = new Set();
function change(next) {
  state = { ...state, ...next };
  localStorage.setItem(KEPT, JSON.stringify(state.kept));
  listeners.forEach((l) => l());
}
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useKept = () => useSyncExternalStore(subscribe, () => state);

// ---- Locked copies ----

const AES = { name: 'AES-GCM', length: 256 };
const IV = 12;
let key;
const theKey = () =>
  (key ??= (async () => {
    const box = createStore('books', 'key');
    const old = await get('key', box);
    if (old) return old;
    const made = await crypto.subtle.generateKey(AES, false, ['encrypt', 'decrypt']); // false: it cannot be read, only used
    await set('key', made, box);
    return made;
  })());

async function lock(blob) {
  const iv = crypto.getRandomValues(new Uint8Array(IV));
  return new Blob([iv, await crypto.subtle.encrypt({ name: AES.name, iv }, await theKey(), await blob.arrayBuffer())]);
}
// The page, or nothing when there is none that this key opens (then it is asked for again).
async function known(address) {
  if (!canKeep) return undefined;
  const there = await (await caches.open(NAME)).match(address);
  if (!there) return undefined;
  try {
    const data = await there.arrayBuffer();
    return new Blob([await crypto.subtle.decrypt({ name: AES.name, iv: data.slice(0, IV) }, await theKey(), data.slice(IV))], { type: 'image/webp' });
  } catch {
    return undefined;
  }
}

async function tidy(cache) {
  const loose = (await cache.keys()).filter((r) => !state.kept.includes(Number(r.url.split('/').at(-3))) && !state.busy[r.url.split('/').at(-3)]);
  await Promise.all(loose.slice(0, Math.max(0, loose.length - MOST)).map((r) => cache.delete(r)));
}

async function fetchPage(id, n, size, { must = false, signal } = {}) {
  const address = addressOf(id, n, size);
  const there = await known(address);
  if (there) return there;
  const { data } = await http.get(`/books/${id}/pages/${n}`, { params: { size }, responseType: 'blob', timeout: 60000, signal });
  if (canKeep) {
    try {
      const cache = await caches.open(NAME);
      await cache.put(address, new Response(await lock(data)));
      if (!must) await tidy(cache);
    } catch (err) {
      if (must) throw Object.assign(err, { code: 'NO_SPACE' }); // the phone is full; for reading it does not matter
    }
  }
  return data;
}

// ---- Pages on the screen ----

// Ready to be painted, so that turning does not stutter; the ones used last are at the end. Never as an address (blob:…) that could be
// opened or saved.
const pictures = new Map(); // 'book/page/size' → { work: promise, picture? }
const PIXELS = 26e6; // about 100 MB: 20 pages, or 7 large ones

function touch(name) {
  const it = pictures.get(name);
  if (it) {
    pictures.delete(name);
    pictures.set(name, it);
  }
  return it;
}
export const readyPage = (id, n, size) => touch(`${id}/${n}/${size}`)?.picture;

export function loadPage(id, n, size) {
  const name = `${id}/${n}/${size}`;
  const again = touch(name);
  if (again) return again.work;
  const it = {};
  it.work = fetchPage(id, n, size)
    .then(createImageBitmap)
    .then((picture) => {
      it.picture = picture;
      let sum = 0;
      for (const [old, x] of [...pictures].reverse()) {
        sum += x.picture ? x.picture.width * x.picture.height : 0;
        if (sum > PIXELS && old !== name) pictures.delete(old);
      }
      return picture;
    });
  pictures.set(name, it);
  it.work.catch(() => pictures.delete(name));
  return it.work;
}

// ---- Keeping a whole book ----

const SIZES = ['m', 's']; // the large pictures only when somebody zooms, with internet
export const sizeToKeep = (book) => SIZES.reduce((sum, s) => sum + (book.bytes?.[s] ?? 0), 0);
const stops = new Map();

export async function keepBook(book) {
  if (stops.has(book.id)) return;
  const stop = new AbortController();
  stops.set(book.id, stop);
  const jobs = SIZES.flatMap((size) => Array.from({ length: book.pageCount }, (_, i) => [i + 1, size]));
  const total = jobs.length;
  let done = 0;
  const tell = () => change({ busy: { ...state.busy, [book.id]: { done, total } } });
  tell();
  const work = async () => {
    for (let job = jobs.shift(); job && !stop.signal.aborted; job = jobs.shift()) {
      await fetchPage(book.id, job[0], job[1], { must: true, signal: stop.signal });
      done += 1;
      tell();
    }
  };
  try {
    navigator.storage?.persist?.().catch(() => {}); // the browser does not clear it by itself
    await Promise.all([work(), work(), work()]);
    if (!stop.signal.aborted) change({ kept: [...state.kept, book.id] });
  } catch (err) {
    if (!stop.signal.aborted) throw err;
  } finally {
    jobs.length = 0;
    stop.abort();
    stops.delete(book.id);
    const { [book.id]: _, ...busy } = state.busy;
    change({ busy });
  }
}
export const stopKeeping = (id) => stops.get(id)?.abort();

export async function dropBook(id) {
  change({ kept: state.kept.filter((x) => x !== id) });
  const cache = await caches.open(NAME);
  await Promise.all((await cache.keys()).filter((r) => r.url.includes(`/kept-books/${id}/`)).map((r) => cache.delete(r)));
}
