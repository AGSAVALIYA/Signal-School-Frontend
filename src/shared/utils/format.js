import dayjs from 'dayjs';

export const todayISO = () => dayjs().format('YYYY-MM-DD');
export const fmtDate = (d) => (d ? dayjs(d).format('D MMM YYYY') : '');
// "Tuesday, 22 December": today, where the year is clear.
export const fmtDay = (d) => (d ? dayjs(d).format('dddd, D MMMM') : '');
export const fmtDateTime = (d) => (d ? dayjs(d).format('D MMM YYYY, HH:mm') : '');
export const fmtTime = (d) => (d ? dayjs(d).format('HH:mm') : '');
export const monthISO = (d = undefined) => dayjs(d).format('YYYY-MM');
// The name of a month from its number: 6 → "June", in the language on screen.
export const monthName = (month) => (month ? dayjs(new Date(2000, month - 1)).format('MMMM') : '');
export const monthShort = (month) => dayjs(new Date(2000, month - 1)).format('MMM');

// Master data may carry translations: { name, nameTranslations: { mr: '...' } }.
export const localName = (item, lng) => (item ? item.nameTranslations?.[lng] || item.name : '');

// First user-perceived letter: keeps Indic conjuncts and vowel signs whole ("क्षितिज" → "क्षि" stays one cluster).
const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const firstLetter = (word) => (segmenter ? segmenter.segment(word)[Symbol.iterator]().next().value?.segment : Array.from(word)[0]) || '';

export const initials = (name = '') => (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(firstLetter).join('').toUpperCase();

// Exam and event days are in the school calendar too, but the school is open on them.
export const isDayOff = (holiday) => Boolean(holiday) && ['holiday', 'weekly_off'].includes(holiday.type);

// The day a form starts with: today, or the day of a school year that is over (or not begun) that is nearest to it.
export const dayIn = (year) => {
  const today = todayISO();
  if (!year) return today;
  return today > year.endDate ? year.endDate : today < year.startDate ? year.startDate : today;
};
