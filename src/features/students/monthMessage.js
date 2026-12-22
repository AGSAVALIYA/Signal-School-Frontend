import dayjs from 'dayjs';

// How a child's month went, for the family: "Farhan came to Signal Shala on 16 of 19 days in December 2026. Absent on: 3,
// 10, 17." `t` and `language` are the guardian's.
export default function monthMessage(t, language, { name, school, month, days, totals }) {
  const list = (status) => days.filter((d) => d.status === status && !d.off).map((d) => Number(d.date.slice(8)));
  const [absent, leave] = [list('A'), list('L')];
  const total = totals.present + totals.absent + totals.leave;
  return [
    t('contact.monthMessage', { name, school, present: totals.present, total, month: dayjs(`${month}-01`).locale(language).format('MMMM YYYY') }),
    absent.length > 0 && t('contact.monthAbsent', { days: absent.join(', ') }),
    leave.length > 0 && t('contact.monthLeave', { days: leave.join(', ') }),
    t(absent.length ? 'contact.monthPlease' : 'contact.monthThanks'),
  ]
    .filter(Boolean)
    .join(' ');
}
