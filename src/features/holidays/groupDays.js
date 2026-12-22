import dayjs from 'dayjs';

// Days in a row with the same name and type (a vacation) become one entry: { ids, from, to, name, type }.
// `days` must be in date order, as GET /holidays sends them.
export function groupDays(days) {
  const groups = [];
  days.forEach((d) => {
    const last = groups.at(-1);
    if (last && last.name === d.name && last.type === d.type && dayjs(last.to).add(1, 'day').format('YYYY-MM-DD') === d.date) {
      last.ids.push(d.id);
      last.to = d.date;
    } else groups.push({ ids: [d.id], from: d.date, to: d.date, name: d.name, type: d.type });
  });
  return groups;
}
