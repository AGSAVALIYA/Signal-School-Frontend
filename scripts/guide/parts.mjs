// What the pages of the guide are made of. Every function returns HTML.
const esc = (s) => String(s);
const CHEVRON =
  '<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"/><path d="M9.5 6.8 14.7 12l-5.2 5.2" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const html = (x) => x;
export const row = (blocks, { wide } = {}) => `<div class="row${wide ? ' wide' : ''}">${blocks.join('')}</div>`;
export const stack = (blocks) => `<div class="stack">${blocks.join('')}</div>`;

// Steps from left to right. `plain`: parts of one thing, not steps: no numbers and no arrows. `from`: goes on counting.
export function flow(steps, { plain, from = 1, title } = {}) {
  const items = steps.map(
    ([head, text], i) =>
      `<li>${plain ? '' : `<span class="n">${i + from}</span>`}<div><b>${esc(head)}</b><small>${esc(text)}</small></div>${plain || i === steps.length - 1 ? '' : CHEVRON}</li>`,
  );
  return `${title ? `<h3 class="flow-title">${title}</h3>` : ''}<ol class="flow${plain ? ' plain' : ''}">${items.join('')}</ol>`;
}

// One step, a question, and what happens for each answer. `first`: which answer stands on top.
export function fork([head, text], question, a, b) {
  const way = ([title, more], tone) => `<div class="way ${tone}">${CHEVRON}<div><b>${title}</b><small>${more}</small></div></div>`;
  return `<div class="fork">
    <div class="step"><div><b>${head}</b><small>${text}</small></div>${CHEVRON}</div>
    <div class="ask"><span>${question}</span></div>
    <div class="ways">${way(a, 'good')}${way(b, 'other')}</div>
  </div>`;
}

const figure =
  (kind) =>
  ([img, caption]) =>
    `<figure class="${kind}"><img src="img/${img}.jpg" alt=""><figcaption>${caption}</figcaption></figure>`;
export const phones = (...list) => `<div class="phones">${list.map(figure('phone')).join('')}</div>`;
export const screens = (...list) => `<div class="screens">${list.map(figure('screen')).join('')}</div>`;

export const notes = (title, list) => `<div class="notes"><h3>${title}</h3><ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul></div>`;

export const table = (head, rows, { ticks } = {}) =>
  `<table class="${ticks ? 'ticks' : ''}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c === 'Yes' || c === '✓' ? `<b class="yes">${c}</b>` : c}</td>` : `<th>${c}</th>`)).join('')}</tr>`)
    .join('')}</tbody></table>`;

// The change of the year on a line of months, for a year from 15 June to 30 April.
export function timeline() {
  const start = Date.UTC(2027, 1, 1);
  const end = Date.UTC(2027, 7, 20);
  const x = (y, m, d) => (100 * (Date.UTC(y, m - 1, d) - start)) / (end - start);
  const months = ['February', 'March', 'April', 'May', 'June', 'July', 'August'].map((name, i) => [name, x(2027, i + 2, 1), Math.min(100, x(2027, i + 3, 1))]);
  const bar = (cls, from, to, text) => `<div class="bar ${cls}" style="left:${from}%;width:${to - from}%">${text}</div>`;
  const mark = (at, title, text, side = '') => `<div class="mark ${side}" style="left:${at}%"><i></i><b>${title}</b><small>${text}</small></div>`;
  return `<div class="timeline">
    <div class="months">${months.map(([name, a, b]) => `<span style="left:${a}%;width:${b - a}%">${name}</span>`).join('')}</div>
    <div class="bars">
      ${bar('old', 0, x(2027, 4, 30), 'School year 2026-27')}
      ${bar('free', x(2027, 4, 30), x(2027, 6, 15), 'Vacation, no attendance')}
      ${bar('new', x(2027, 6, 15), 100, 'School year 2027-28')}
    </div>
    <div class="marks">
      ${mark(x(2027, 3, 16), '45 days before the end', 'Today reminds the principal', 'left')}
      ${mark(x(2027, 4, 14), 'Prepare the next year', 'Four steps, some minutes. Any day before 15 June will do', '')}
      ${mark(x(2027, 6, 15), 'It starts by itself', 'Classes, children, teachers and roll numbers are there', 'strong left')}
      ${mark(x(2027, 7, 15), '30 days later', 'Marks of the old year are closed', '')}
    </div>
  </div>`;
}
