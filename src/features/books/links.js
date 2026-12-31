import { useMemo } from 'react';
import { useSections } from '../../shared/components/SectionSelect';
import { useBooks } from './useBooks';

// From the syllabus into the books. A book's list of contents says which page explains a topic (by its text, for a subject) and on
// which page a month begins.
const plain = (text) =>
  String(text)
    .replace(/[\s.,?!:;()'"‘’–-]+/g, '')
    .toLowerCase();

// books: from the server; → find({ level, subject, month, content }) = { book, page } or undefined. First the page that explains
// the topic, else the month of that subject.
export function finder(books) {
  const lists = books
    .filter((b) => b.ready && b.contents?.length)
    .map((book) => ({
      book,
      levels: book.levels.map(plain),
      entries: book.contents.map((c) => ({ ...c, subjects: c.subjects?.map(plain), topics: new Set((c.topics ?? []).map(plain)) })),
    }));
  return ({ level, subject, month, content }) => {
    const [l, s, t] = [plain(level ?? ''), plain(subject), content && plain(content)];
    const mine = lists.filter((x) => !x.levels.length || x.levels.includes(l));
    const forSubject = (e) => !e.subjects?.length || e.subjects.includes(s);
    for (const fits of [(e) => t && e.topics.has(t) && forSubject(e), (e) => e.month === month && forSubject(e)])
      for (const { book, entries } of mine) {
        const e = entries.find(fits);
        if (e) return { book, page: e.page };
      }
    return undefined;
  };
}

// → link({ sectionId, subject, month, content }) = the address of the page, or undefined.
export function useBookLinks() {
  const { data } = useBooks();
  const { sections } = useSections();
  return useMemo(() => {
    const find = finder(data?.data ?? []);
    const levels = new Map(sections.map((s) => [s.id, s.Grade?.name ?? s.name]));
    return ({ sectionId, ...about }) => {
      const hit = find({ level: levels.get(sectionId), ...about });
      return hit && `/books/${hit.book.id}?page=${hit.page}`;
    };
  }, [data, sections]);
}
