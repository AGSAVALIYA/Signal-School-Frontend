// What is worked out from the register of a class: how often a child came, month by month, and how large it is printed.
const CAME = ['P', 'LATE'];
export const LOW = 75; // below this a child misses too much school

const count = (marks) => {
  const present = marks.filter((s) => CAME.includes(s)).length;
  return { present, marked: marks.length, percent: marks.length ? Math.round((100 * present) / marks.length) : null };
};
const sum = (parts) => {
  const [present, marked] = ['present', 'marked'].map((k) => parts.reduce((n, p) => n + p[k], 0));
  return { present, marked, percent: marked ? Math.round((100 * present) / marked) : null };
};

// { months: ['2026-06', …], rows: [{ …child, months: { '2026-06': { present, marked, percent } } }], all: the whole class }.
// Days off do not count, also when somebody was marked on them.
export function byMonth({ days, students }) {
  const counted = days.filter((d) => !d.off).map((d) => d.date);
  const months = [...new Set(days.map((d) => d.date.slice(0, 7)))];
  const rows = students.map((s) => ({
    ...s,
    months: Object.fromEntries(months.map((m) => [m, count(counted.filter((d) => d.startsWith(m) && s.statuses[d]).map((d) => s.statuses[d]))])),
  }));
  return { months, rows, all: Object.fromEntries(months.map((m) => [m, sum(rows.map((r) => r.months[m]))])) };
}

// One day of a class: who came, was on leave, was absent.
export function dayCount(students, date) {
  const n = (...of) => students.filter((s) => of.includes(s.statuses[date])).length;
  const [present, leave, absent] = [n(...CAME), n('L'), n('A')];
  return { present, leave, absent, marked: present + leave + absent };
}

// Is there anything to print? Not on a day off, nor on a day without attendance.
export function hasRows({ sections, students, days }) {
  if (sections) return sections.length > 0;
  return students.length > 0 && (days.length > 1 || (!days[0].off && dayCount(students, days[0].date).marked > 0));
}

// All classes together.
export function schoolTotal(sections) {
  const add = (k) => sections.reduce((n, s) => n + s[k], 0);
  const [children, present, leave, absent] = ['children', 'present', 'leave', 'absent'].map(add);
  return { children, present, leave, absent, percent: sum([{ present, marked: present + leave + absent }]).percent };
}

// How high the rows and how large the letters are on A4, so that a class of 40 with its header, the line of totals and the
// legend stays on one page. More children are spread evenly over as few pages as possible. `rows`: with the line of totals;
// `high`: height in mm of what is no row (title, header, legend).
const PAGE = { portrait: 273, landscape: 190 }; // mm between the margins, see @page in styles.css
const [LOWEST, HIGHEST] = [3.8, 7.5];
export function paperRows(rows, { portrait = false, high = 23, largest = 10 } = {}) {
  const room = PAGE[portrait ? 'portrait' : 'landscape'] - high;
  const pages = Math.max(1, Math.ceil((rows * LOWEST) / room));
  const row = Math.min(HIGHEST, Math.floor((100 * room) / Math.ceil(rows / pages)) / 100);
  return { pages, row, font: Math.min(largest, Math.round(row * 18) / 10) };
}
