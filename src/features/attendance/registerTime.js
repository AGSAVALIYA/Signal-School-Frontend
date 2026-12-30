import dayjs from 'dayjs';
import { dayIn } from '../../shared/utils/format';

// The time of the attendance register: a day, a week (Monday to Sunday), a month or any other dates. It lives in the address
// (`period`, `day`, `month`, `from`, `to`), so that Back, a reload and a shared link show the same.
export const PERIODS = ['day', 'week', 'month', 'dates'];
export const LONGEST_GRID = 31; // days beside each other; a longer time is shown month by month

const iso = (d) => d.format('YYYY-MM-DD');
export const addDays = (date, n) => iso(dayjs(date).add(n, 'day'));
const addMonths = (month, n) => dayjs(`${month}-01`).add(n, 'month').format('YYYY-MM');
const monday = (date) => addDays(date, -((dayjs(date).day() + 6) % 7));
const lastOf = (month) => iso(dayjs(`${month}-01`).endOf('month'));

// Also a year that is still being typed (0202) is a date: the field must not jump back to another one meanwhile.
const isDay = (v) => {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v ?? '') && new Date(`${v}T00:00:00Z`);
  return Boolean(d) && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
};
const isMonth = (v) => isDay(`${v}-01`);

// Every month of a school year.
export function monthsOf(year) {
  const months = [];
  if (year) for (let m = year.startDate.slice(0, 7); m <= year.endDate; m = addMonths(m, 1)) months.push(m);
  return months;
}

// What the address asks for. Nothing in it: the month of today (of a year that is over, its last month).
//   wrong: the last day is before the first. outside: not in the school year on screen. ask: the same for the server.
//   dates: what "other dates" starts with, or had before.
export function timeOf(params, year) {
  const read = (key, ok) => (ok(params.get(key)) ? params.get(key) : null);
  const [day, month, from, to] = [read('day', isDay), read('month', isMonth), read('from', isDay), read('to', isDay)];
  const today = dayIn(year);
  const period = PERIODS.includes(params.get('period')) ? params.get('period') : month ? 'month' : day ? 'day' : from || to ? 'dates' : 'month';
  const dates = { from: from ?? year?.startDate ?? `${today.slice(0, 7)}-01`, to: to ?? today };
  const time = { period, dates, ask: null };
  if (period === 'day') {
    time.day = day ?? today;
    [time.from, time.to] = [time.day, time.day];
  } else if (period === 'week') {
    time.day = day ?? today;
    [time.from, time.to] = [monday(time.day), addDays(monday(time.day), 6)];
  } else if (period === 'month') {
    time.month = month ?? today.slice(0, 7);
    [time.from, time.to] = [`${time.month}-01`, lastOf(time.month)];
  } else {
    [time.from, time.to] = [dates.from, dates.to];
  }
  time.wrong = time.to < time.from;
  time.outside = Boolean(year) && !time.wrong && (time.to < year.startDate || time.from > year.endDate);
  if (time.wrong || time.outside) return time;
  // Before the first day of the year and after its last one there is nothing to see.
  const within = (d) => (!year ? d : d < year.startDate ? year.startDate : d > year.endDate ? year.endDate : d);
  time.ask = time.month ? { month: time.month } : { from: within(time.from), to: within(time.to) };
  return time;
}

// One day, week or month on or back: what changes in the address, or null at the end of the school year.
export function stepOf(time, n, year) {
  const inYear = (from, to) => !year || (to >= year.startDate && from <= year.endDate);
  if (time.period === 'day') {
    const day = addDays(time.day, n);
    return inYear(day, day) ? { day } : null;
  }
  if (time.period === 'week') {
    const day = addDays(time.from, 7 * n);
    return inYear(day, addDays(day, 6)) ? { day } : null;
  }
  const month = addMonths(time.month, n);
  return inYear(`${month}-01`, lastOf(month)) ? { month } : null;
}

// Another kind of time shows the same days as closely as it can: today if it was in sight, else the first day.
// From and To stay in the address for whoever comes back to them.
export function switchTo(period, time, year) {
  if (period === 'dates') return { period, day: null, month: null, ...time.dates };
  const today = dayIn(year);
  const near = time.wrong || time.outside || (time.from <= today && today <= time.to) ? today : year && time.from < year.startDate ? year.startDate : time.from;
  return { period, day: period === 'month' ? null : near, month: period === 'month' ? near.slice(0, 7) : null };
}

// "28 Dec – 3 Jan", "7 – 13 Dec"; with `full` the years as well: "28 Dec 2026 – 3 Jan 2027".
export function rangeText(from, to, full = false) {
  const [a, b] = [dayjs(from), dayjs(to)];
  const end = b.format(full ? 'D MMM YYYY' : 'D MMM');
  if (from === to) return end;
  const same = (unit) => a.isSame(b, unit);
  return `${a.format(same('month') ? 'D' : full && !same('year') ? 'D MMM YYYY' : 'D MMM')} – ${end}`;
}

// A day or a week is printed on an upright page, more on one that lies.
export const isShort = ({ from, to }) => to <= addDays(from, 6);

// The time of a register that the server sent, in words: for the head of the printed page.
export const timeText = ({ month, from, to }) =>
  month ? dayjs(`${month}-01`).format('MMMM YYYY') : from === to ? dayjs(from).format('dddd, D MMMM YYYY') : rangeText(from, to, true);
