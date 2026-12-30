import { alike } from './ask';
import { NEARLY, fit, wordsOf } from './words';

// What the server found, put in order: the group with the best match first, and in it the best one first. Every thing gets a
// rank as in words.js, so that things and pages can be compared.
const NAMED = 0.5; // found by naming a tab: right behind what has all the typed words in its own name
const KNOWN_BY_ELSE = 5; // by a phone number or a part of a name

// How the words that were asked fit one thing of a kind.
const FITS = {
  students: (x) => ({ names: [wordsOf(x.name), wordsOf(x.grNumber)] }),
  staff: (x) => ({ names: [wordsOf(x.name)] }),
  sections: (x) => ({ names: [wordsOf(x.name)] }),
  subjects: (x) => ({ names: [wordsOf(x.name)], place: wordsOf(x.sectionName) }),
  topics: (x) => ({ names: [wordsOf(x.name)], place: wordsOf(`${x.subjectName} ${x.sectionName}`) }),
  holidays: (x) => ({ names: [wordsOf(x.name)] }),
  activities: (x) => ({ names: [wordsOf(x.name)] }),
  years: (x) => ({ names: [wordsOf(x.name)] }),
};
const KINDS = Object.keys(FITS);

// The "a" of "std 1 a" begins many a lesson: something must be found by a real word of its own name.
const meant = (words, name) => words.some((x) => x.length > 1 && !/\d/.test(x) && wordsOf(name).some((w) => w.startsWith(x)));

// Topics found because their chapter is called so are one chapter.
function lessons(topics, words) {
  const own = topics.filter((x) => meant(words, x.name));
  const chapters = new Map(topics.filter((x) => !own.includes(x) && meant(words, x.chapterName)).map((x) => [x.chapterId, x]));
  return [...[...chapters.values()].map((x) => ({ ...x, id: x.chapterId, name: x.chapterName, chapter: true })), ...own];
}

// The answer to one question without what only looks like a match: { students: [{ …, rank, tab }], … }
export function read(data, { words, tabs }, guessed) {
  const lists = {
    ...data,
    subjects: (data.subjects ?? []).filter((x) => meant(words, x.name)),
    topics: lessons(data.topics ?? [], words),
  };
  const out = {};
  for (const kind of KINDS) {
    out[kind] = (lists[kind] ?? [])
      .filter((x) => !guessed || alike(words, x.name))
      .map((x) => {
        const rank = guessed ? NEARLY : (fit(words, FITS[kind](x)) ?? KNOWN_BY_ELSE);
        const tab = tabs?.[kind];
        return { ...x, kind, tab, rank: rank + (tab ? NAMED : 0) + (kind === 'topics' ? 1 : 0) };
      });
  }
  // Somebody who has the tab that was named; only if there is nobody, those who were found without it.
  if (tabs && KINDS.some((kind) => out[kind].some((x) => x.tab))) for (const kind of KINDS) out[kind] = out[kind].filter((x) => x.tab);
  return out;
}
export const isEmpty = (found) => KINDS.every((kind) => !found[kind].length);

// Several answers in one; a thing found twice stands where it was found first.
export function merge(answers) {
  const out = Object.fromEntries(KINDS.map((kind) => [kind, []]));
  for (const kind of KINDS)
    for (const x of answers.flatMap((a) => a[kind]))
      if (!out[kind].some((y) => (x.id ? y.id === x.id && y.chapter === x.chapter : y.name === x.name))) out[kind].push(x);
  return out;
}

// [{ kind, items }] with the best first. Lessons stand together: a subject, its chapters and topics.
const ORDER = ['students', 'sections', 'places', 'lessons', 'staff', 'holidays', 'activities', 'years'];
const EACH = 8;
export function groupsOf(found, places) {
  const { subjects, topics, ...rest } = found;
  const all = { ...rest, lessons: [...subjects, ...topics], places: places.map(({ thing, rank }) => ({ ...thing, kind: 'places', rank })) };
  const right = Object.values(all)
    .flat()
    .some((x) => x.rank < NEARLY);
  return ORDER.map((kind) => ({
    kind,
    items: all[kind]
      .filter((x) => !right || x.rank < NEARLY) // something fits as it was typed: no guesses beside it
      .sort((a, b) => a.rank - b.rank)
      .slice(0, EACH),
  }))
    .filter((g) => g.items.length)
    .sort((a, b) => a.items[0].rank - b.items[0].rank);
}
