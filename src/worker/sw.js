// The offline worker: the app opens and attendance can be taken without internet. Built into /sw.js by offlinePlugin.js,
// which fills in FILES (address → fingerprint of every file of this version). Plain browser code, nothing is imported.
//  1. The app itself (scripts, styles, start page) is copied to the phone once per version and always answered from there.
//  2. The screens a teacher needs in class ask the server first and fall back to the last answer.
//  3. Fonts stay on the phone from their first use.
// A new version is copied beside the old one and takes over only when the app says so (useNewVersion.js).
const FILES = {}; /* FILES */

const APP = 'app-files';
const FONTS = 'fonts';
const ANSWERS = 'api-read'; // also read by features/attendance/schoolDay.js, deleted at logout by app/AuthContext.jsx
const READS = /\/api\/v1\/(today|me|attendance\/today|attendance\/sections\/.+|sections|academic-years|books(\/\d+)?)$/;
const PATIENCE = 8000;
const WEEK = 7 * 86400000;

const keyOf = (path) => `${path}?v=${FILES[path]}`;

// Files that this version shares with the one before are there already. One missing file fails the whole version, and the
// browser tries again later; a few at a time, so that the app in front stays quick.
async function copyApp() {
  const cache = await caches.open(APP);
  const waiting = Object.keys(FILES);
  const work = async () => {
    for (let path = waiting.shift(); path; path = waiting.shift()) {
      if (await cache.match(keyOf(path))) continue;
      const res = await fetch(path, { cache: path.startsWith('/assets/') ? 'default' : 'reload' });
      if (!res.ok || res.redirected) throw new Error(`${path}: ${res.status}`);
      await cache.put(keyOf(path), res);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
}

async function dropOld() {
  const cache = await caches.open(APP);
  const mine = new Set(Object.keys(FILES).map((path) => new URL(keyOf(path), self.location).href));
  await Promise.all((await cache.keys()).filter((r) => !mine.has(r.url)).map((r) => cache.delete(r)));
  // What versions before this worker had stored.
  await Promise.all((await caches.keys()).filter((name) => name.startsWith('workbox-')).map((name) => caches.delete(name)));
}

const copyOf = async (path) => (await caches.open(APP)).match(keyOf(path));
const fromApp = async (path, request) => (await copyOf(path)) || fetch(request);

// The oldest entries come first: a new answer goes to the end.
async function keep(name, key, res, most) {
  const cache = await caches.open(name);
  await cache.put(key, res);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - most)).map((k) => cache.delete(k)));
}

async function font(request, wait) {
  const known = await caches.match(request, { cacheName: FONTS });
  if (known) return known;
  const res = await fetch(request);
  if (res.ok) wait(keep(FONTS, request, res.clone(), 40));
  return res;
}

// The same address answers differently per person, school and year: they are part of the key.
function answerKey(request) {
  const h = (name) => request.headers.get(name) || '';
  let user = '';
  try {
    user = JSON.parse(atob(h('Authorization').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub;
  } catch {
    /* not logged in */
  }
  const url = new URL(request.url);
  url.searchParams.set('_for', [user, h('X-School-Id'), h('X-Academic-Year')].join('.'));
  return url.href;
}

// Children's names stay on a phone for a week at most. (The time is noted here: the server's own `date` cannot be read when
// the API has another address than the app.)
const KEPT = 'x-kept-at';
const noted = (res) => {
  const headers = new Headers(res.headers);
  headers.set(KEPT, Date.now());
  return new Response(res.body, { status: res.status, headers });
};
const tooOld = (res) => Date.now() - (Number(res.headers.get(KEPT)) || Date.parse(res.headers.get('date')) || 0) > WEEK;
async function forgetOld() {
  const cache = await caches.open(ANSWERS);
  for (const key of await cache.keys()) if (tooOld(await cache.match(key))) await cache.delete(key);
}

async function answer(request, wait) {
  const key = answerKey(request);
  const known = async () => {
    const res = await caches.match(key, { cacheName: ANSWERS });
    return res && !tooOld(res) ? res : undefined;
  };
  const asked = fetch(request).then((res) => {
    if (res.status === 200) wait(keep(ANSWERS, key, noted(res.clone()), 200));
    return res;
  });
  wait(asked.catch(() => {})); // a late answer is kept too
  const late = new Promise((done) => setTimeout(done, PATIENCE)).then(known);
  try {
    return (await Promise.race([asked, late])) || (await asked);
  } catch (err) {
    const res = await known();
    if (res) return res;
    throw err;
  }
}

self.addEventListener('install', (e) => e.waitUntil(copyApp()));
self.addEventListener('activate', (e) => e.waitUntil(Promise.all([dropOld(), forgetOld()])));
// The second question is how versions up to December 2026 ask, which may still be open on a phone.
self.addEventListener('message', (e) => (e.data === 'take over' || e.data?.type === 'SKIP_WAITING') && self.skipWaiting());
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const wait = (promise) => e.waitUntil(promise);
  if (READS.test(url.pathname)) e.respondWith(answer(request, wait));
  else if (request.destination === 'font') e.respondWith(font(request, wait));
  else if (url.origin !== self.location.origin || /^\/(api|files|health)/.test(url.pathname)) return;
  else if (FILES[url.pathname]) e.respondWith(fromApp(url.pathname, request));
  else if (request.mode === 'navigate') e.respondWith(fromApp('/index.html', request));
});
