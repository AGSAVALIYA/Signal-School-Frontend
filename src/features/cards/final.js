import { GRADES, TERMS, linesOf } from './forms';

// The tab beside the four terms: all of them together.
export const FINAL = 'final';

const POINTS = { A: 3, B: 2, C: 1 };
// The average of some grades as a grade again, or null when there is none. In the middle between two it is the better one.
export function average(grades) {
  const given = grades.filter((g) => POINTS[g]);
  if (!given.length) return null;
  const mean = given.reduce((sum, g) => sum + POINTS[g], 0) / given.length;
  return mean >= 2.5 ? 'A' : mean >= 1.5 ? 'B' : 'C';
}

// What the lines of a card come to: for each section its grade in every term and over the year, the same for the whole card, and how many
// lines have which grade.
export function summaryOf(form, answers) {
  const of = (ids, term) => ids.map((id) => answers[`${id}.${term}`]);
  const row = (ids) => {
    const terms = TERMS.map((term) => of(ids, term));
    return { terms: terms.map(average), year: average(terms.flat()) };
  };
  const all = linesOf(form).map((l) => l.id);
  return {
    sections: form.sections.map(([letter, title, lines], s) => ({ letter, title, ...row(lines.map((_, n) => `${s + 1}.${n + 1}`)) })),
    whole: row(all),
    counts: Object.keys(GRADES).map((grade) => ({ grade, terms: TERMS.map((term) => of(all, term).filter((g) => g === grade).length) })),
  };
}
