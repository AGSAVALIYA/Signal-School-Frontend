// Prints the guide to docs/Signal-School-Guide.pdf with Playwright's Chromium: A4 lying, one topic per page, an index with links.
//   node scripts/guide/build.mjs
// The content is in pages.mjs, the pictures in img/ come from screenshots.mjs. Refuses a page whose content does not fit.
import { chromium } from '@playwright/test';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PARTS } from './pages.mjs';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const out = path('../../docs/Signal-School-Guide.pdf');
const FIRST = 3; // after the cover and the index
const all = PARTS.flatMap((part) => part.pages.map((page) => ({ ...page, part })));
const numberOf = new Map(all.map((page, i) => [page.id, i + FIRST]));

const foot = (n) =>
  `<div class="foot"><span>Signal School. All children and people on the pictures are made up.</span><a href="#index">Index</a><span>${n}</span></div>`;
const COOKIE = (() => {
  // The wavy ring of the login page.
  const r = (a) => 88 + 6 * Math.cos(12 * a);
  return Array.from({ length: 361 }, (_, i) => (i * Math.PI) / 180)
    .map((a, i) => `${i ? 'L' : 'M'}${(100 + r(a) * Math.cos(a)).toFixed(1)} ${(100 + r(a) * Math.sin(a)).toFixed(1)}`)
    .join('');
})();

const cover = `<section class="page cover blue">
  <div class="left"><div class="logos"><img src="../../public/signal-shala.svg" alt="Signal Shala"><img src="../../public/samarth-bharat.webp" alt="Samarth Bharat Vyaspeeth"></div><h1>Signal School, from start to end</h1>
    <p class="lead">What the system does, who does what, and how a day, a semester and a school year run through it.</p>
    <p class="langs">English, हिंदी, मराठी, ગુજરાતી</p></div>
  <div class="right"><svg viewBox="0 0 200 200"><path d="${COOKIE}Z" fill="#c9d9f7"/></svg><img src="img/today.jpg" alt=""><img src="img/take.jpg" alt=""></div>
</section>`;

const section = (part) =>
  `<section class="${part.tone}"><h3>${part.name}</h3>${part.pages.map((p) => `<a href="#${p.id}">${p.title}<span>${numberOf.get(p.id)}</span></a>`).join('')}</section>`;
const COLUMNS = [
  [0, 1, 2],
  [3, 4],
  [5, 6, 7],
];
const index = `<section class="page blue" id="index"><div class="head"><h2>Index</h2><p>Tap a line to go there. “Index” at the foot of every page leads back.</p></div>
  <div class="body"><div class="index">${COLUMNS.map((c) => `<div class="column">${c.map((i) => section(PARTS[i])).join('')}</div>`).join('')}</div></div>${foot(2)}</section>`;

const pages = all.map(
  ({
    id,
    title,
    lead,
    who = [],
    body,
    part,
  }) => `<section class="page ${part.tone}" id="${id}"><div class="head"><span class="part">${part.name}</span><h2>${title}</h2>
    <div class="who">${who.map((w) => `<span>${w}</span>`).join('')}</div><p>${lead}</p></div><div class="body">${body.join('')}</div>${foot(numberOf.get(id))}</section>`,
);
const file = path('guide.html');
writeFileSync(
  file,
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Signal School, from start to end</title><link rel="stylesheet" href="guide.css"></head><body>${cover}${index}${pages.join('')}</body></html>`,
);

const localChromium = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(existsSync(localChromium) ? { executablePath: localChromium } : {});
const page = await browser.newPage({ viewport: { width: 1123, height: 794 } });
await page.goto(pathToFileURL(file).href, { waitUntil: 'networkidle' });
const wrong = await page.evaluate(async (numbers) => {
  await globalThis.document.fonts.ready;
  const { document } = globalThis;
  document.querySelectorAll('[data-page]').forEach((el) => (el.textContent = numbers[el.dataset.page] ?? '?'));
  const problems = [...document.querySelectorAll('img')].filter((i) => !i.naturalWidth).map((i) => `no picture ${i.getAttribute('src')}`);
  for (const a of document.querySelectorAll('a[href^="#"]'))
    if (!document.querySelector(a.getAttribute('href'))) problems.push(`link to nowhere ${a.getAttribute('href')}`);
  for (const p of document.querySelectorAll('.page:not(.cover)')) {
    const end = p.querySelector('.foot').getBoundingClientRect().top - 4;
    const low = Math.max(...[...p.querySelectorAll('.body *')].map((el) => el.getBoundingClientRect().bottom));
    const right = Math.max(...[...p.querySelectorAll('.body *')].map((el) => el.getBoundingClientRect().right - p.getBoundingClientRect().left));
    if (low > end) problems.push(`${p.id || 'index'}: ${Math.round(low - end)} px too high`);
    if (right > p.offsetWidth - 45) problems.push(`${p.id || 'index'}: ${Math.round(right - p.offsetWidth + 52)} px too wide`);
  }
  return problems;
}, Object.fromEntries(numberOf));
if (wrong.length) console.error(wrong.join('\n'));
await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true });
await browser.close();
console.log(`${out}: ${all.length + 2} pages`);
process.exit(wrong.length ? 1 : 0);
