// The points on which a month of a teacher is judged. Seven are there from the start, with names in all languages (`work.points.…`); a trust renames
// and removes them and adds its own (PointsPage.jsx). Reviews belong to the keys, never to the names.
const STANDARD = ['syllabus', 'innovation', 'teaching', 'children', 'parents', 'programmes', 'goals'];

export const pointName = (t, { key, name }) => name ?? (STANDARD.includes(key) ? t(`work.points.${key}`) : key);
// What a review shows: the points of today, and those of then that were removed since.
// A report that a phone kept from before has no points of its own: then the seven.
export const pointsFor = (points = STANDARD.map((key) => ({ key })), review) => points.filter((p) => !p.removed || review.points[p.key]);

// What is sent: a name of our own only where it differs from the usual one, so that the others follow the language of whoever reads.
export const toBody = (t, list) =>
  list
    .map(({ key, isNew, text }) => ({ key: isNew ? null : key, text: text.trim() }))
    .map(({ key, text }) => ({ key, name: STANDARD.includes(key) && text === t(`work.points.${key}`) ? null : text }));

// The first thing that is wrong with a list, or null.
export function problemOf(list) {
  const names = list.map((p) => p.text.trim().toLowerCase());
  if (!names.length || names.includes('')) return 'REQUIRED';
  return new Set(names).size < names.length ? 'DUPLICATE' : null;
}
