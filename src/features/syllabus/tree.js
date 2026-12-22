// The syllabus editor's copy of the chapters. Every chapter and topic has a stable `key`, new ones too, so moving and
// removing rows never mixes up what is typed in them. `paste` holds topics typed in the "Add topics" box.
let next = 0;
const key = () => `new-${++next}`;

export const toTree = (chapters) =>
  chapters.map((c) => ({
    key: c.id,
    id: c.id,
    name: c.name,
    paste: '',
    topics: c.Topics.map((x) => ({ key: x.id, id: x.id, content: x.content, locked: Boolean(x.completion) })),
  }));

export const newChapter = () => ({ key: key(), name: '', paste: '', topics: [] });

// One topic per line. Numbers and bullets copied along from a document ("1. ", "• ") are left out.
const lines = (text) =>
  text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[•●▪*-]|\d{1,3}[.)])\s+/, '').trim())
    .filter(Boolean);
export const addPasted = (c) => ({ ...c, paste: '', topics: [...c.topics, ...lines(c.paste).map((content) => ({ key: key(), content }))] });

export function move(list, i, d) {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const copy = [...list];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

const hasTopics = (c) => c.topics.some((x) => x.content.trim());
// Chapters without a name whose topics would be lost.
export const unnamed = (tree) => new Set(tree.filter((c) => !c.name.trim() && (hasTopics(c) || c.paste.trim())).map((c) => c.key));

// Body of PUT /syllabus/subjects/:id. Topics still in the "Add topics" box count too; empty rows are left out.
export const toBody = (tree) => ({
  chapters: tree
    .map(addPasted)
    .filter((c) => c.name.trim())
    .map((c) => ({
      ...(c.id ? { id: c.id } : {}),
      name: c.name.trim(),
      topics: c.topics.filter((x) => x.content.trim()).map((x) => ({ ...(x.id ? { id: x.id } : {}), content: x.content.trim() })),
    })),
});
