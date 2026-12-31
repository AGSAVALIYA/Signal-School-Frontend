import dayjs from 'dayjs';
import { todayISO } from '../../shared/utils/format';
import { timeOf } from '../attendance/registerTime';

// "7:33" from 453 minutes.
export const hours = (minutes) => (minutes ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}` : '–');

// The days one can choose: from the month of the first punch to today. (The staff's attendance does not belong to a school year.)
export const spanOf = (since) => ({ name: '', startDate: `${(since ?? todayISO()).slice(0, 7)}-01`, endDate: todayISO() });

// The same address as the register of the children, but a page without a time shows today, and one person their month.
export function staffTimeOf(params, span) {
  const own = new URLSearchParams(params);
  if (!['period', 'day', 'month', 'from', 'to'].some((key) => own.has(key))) own.set('period', own.has('person') ? 'month' : 'day');
  return timeOf(own, span);
}

// Days with something to say about one person: a punch, an absence, or a day off.
export const daysOf = (data) =>
  data.days
    .filter((d) => d.date <= data.today && (data.staff[0]?.days[d.date] || d.off))
    .map((d) => ({ ...d, ...data.staff[0]?.days[d.date], id: d.date, name: dayjs(d.date).format('ddd, D MMM') }));

// Per person how many days in each month, for a time that is too long for a column per day.
export function monthsOf(data) {
  const months = [...new Set(data.days.map((d) => d.date.slice(0, 7)))].filter((m) => m <= data.today.slice(0, 7));
  const rows = data.staff.map((p) => {
    const came = Object.fromEntries(months.map((m) => [m, 0]));
    for (const [date, day] of Object.entries(p.days)) if (day.in) came[date.slice(0, 7)] += 1;
    return { ...p, months: came };
  });
  return { months, rows };
}
