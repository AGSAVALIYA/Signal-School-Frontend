import { CARE, GRADES, GRADE_NAMES, HOME, TERMS, TERM_NAMES, TITLES, linesOf, noteOf } from './forms';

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

// Every word somebody wrote on a card, as { place, about, term, text }: about the child as a whole first, then line by line.
export function commentsOf(form, answers) {
  const halves = [1, 2].map((half) => [half, TERM_NAMES[half * 2 - 1]]); // सहामाही, वार्षिक
  const remark = (half) => {
    const grade = answers[`remark.${half}`];
    return [grade && `${GRADES[grade]} (${GRADE_NAMES[grade]})`, answers[noteOf(`remark.${half}`)]].filter(Boolean).join(', ');
  };
  const twice = (what, names) =>
    names.flatMap((about, i) =>
      halves.map(([half, term]) => ({ place: `${what}.${i + 1}.${half}`, about, term, text: answers[noteOf(`${what}.${i + 1}.${half}`)] })),
    );
  return [
    ...halves.map(([half, term]) => ({ place: `remark.${half}`, about: TITLES.remark, term, text: remark(half) })),
    ...halves.map(([half, term]) => ({ place: `about.${half}`, about: TITLES.about, term, text: answers[`about.${half}`] })),
    { place: 'skills', about: TITLES.skills, term: '', text: answers.skills },
    ...linesOf(form).flatMap(({ id, text: about }) =>
      TERMS.map((term) => ({ place: `${id}.${term}`, about, term: TERM_NAMES[term - 1], text: answers[noteOf(`${id}.${term}`)] })),
    ),
    ...twice('care', CARE),
    ...twice('home', HOME),
  ].filter((c) => c.text);
}
