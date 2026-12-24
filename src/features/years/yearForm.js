import dayjs from 'dayjs';
import { todayISO } from '../../shared/utils/format';

// Next year's name and dates from a year: "2025-26" → "2026-27". A school that was not used for a while gets the year it
// is in now, not one that is over as well.
export function suggestNext(year, today = todayISO()) {
  const shift = (d) => dayjs(d).add(1, 'year').format('YYYY-MM-DD');
  const name = year.name.replace(
    /(\d{4})(\D+)(\d{2,4})/,
    (_, a, sep, b) => `${Number(a) + 1}${sep}${String((Number(b) + 1) % 10 ** b.length).padStart(b.length, '0')}`,
  );
  const next = { name: name === year.name ? `${year.name} +1` : name, startDate: shift(year.startDate), endDate: shift(year.endDate) };
  return next.endDate < today ? suggestNext(next, today) : next;
}

// Problems the server would refuse, found while the form is still open: { field: { key, params } } of i18n texts.
export function yearProblems({ name, startDate, endDate }, others) {
  const problems = {};
  if (!name.trim()) problems.name = { key: 'fieldErrors.REQUIRED' };
  else if (others.some((y) => y.name === name.trim())) problems.name = { key: 'years.nameTaken' };
  if (!startDate) problems.startDate = { key: 'fieldErrors.REQUIRED' };
  if (!endDate) problems.endDate = { key: 'fieldErrors.REQUIRED' };
  if (startDate && endDate) {
    if (endDate <= startDate) problems.endDate = { key: 'fieldErrors.END_BEFORE_START' };
    else {
      const overlap = others.find((y) => y.startDate <= endDate && y.endDate >= startDate);
      // Under the date that has to be changed: a year that begins later is reached by the last day.
      if (overlap) problems[overlap.startDate > startDate ? 'endDate' : 'startDate'] = { key: 'years.overlap', params: { name: overlap.name } };
    }
  }
  return problems;
}
