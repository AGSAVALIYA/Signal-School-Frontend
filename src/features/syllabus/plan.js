// The plan of a school year: subject → month → topics.

// A teacher often teaches the same subject to several classes together: one group for each subject, and one line for each
// topic with an item for every class it is planned for.
export function together(subjects) {
  const groups = new Map();
  for (const s of subjects) {
    const key = s.name.trim().toLowerCase();
    if (!groups.has(key)) groups.set(key, { key, name: s.name, classes: [], lines: new Map() });
    const g = groups.get(key);
    g.classes.push({ id: s.sectionId, name: s.sectionName, subjectId: s.id });
    for (const x of s.topics) {
      const k = x.content.trim().toLowerCase();
      if (!g.lines.has(k)) g.lines.set(k, { key: `${key} ${k}`, content: x.content, items: [] });
      g.lines.get(k).items.push({ ...x, sectionId: s.sectionId, sectionName: s.sectionName, mine: s.mine });
    }
  }
  return [...groups.values()].map((g) => ({ ...g, lines: [...g.lines.values()] }));
}

// The rows of GET /syllabus/progress, one per class.
export function byClass(rows) {
  const classes = new Map();
  for (const r of rows) {
    const c = classes.get(r.sectionId) ?? {
      id: r.sectionId,
      name: r.sectionName,
      children: r.children,
      monthTotal: 0,
      monthDone: 0,
      late: 0,
      total: 0,
      done: 0,
    };
    for (const k of ['monthTotal', 'monthDone', 'late', 'total', 'done']) c[k] += r[k];
    classes.set(r.sectionId, c);
  }
  return [...classes.values()];
}

// The editor's copy of the plan: every month of the year, also the empty ones. Every topic has a stable `key`, new ones too, so
// that moving and removing rows never mixes up what is typed in them. `paste` holds what is typed in the "Add topics" box.
let next = 0;
const key = () => `new-${++next}`;

export const toMonths = (months, topics) =>
  months.map((month) => ({
    month,
    paste: '',
    topics: topics.filter((x) => x.month === month).map((x) => ({ key: x.id, id: x.id, content: x.content, locked: Boolean(x.completedOn) })),
  }));

// One topic per line. Numbers and bullets copied along from a document ("1. ", "• ") are left out.
const lines = (text) =>
  text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[•●▪*-]|\d{1,3}[.)])\s+/, '').trim())
    .filter(Boolean);
export const addPasted = (m) => ({ ...m, paste: '', topics: [...m.topics, ...lines(m.paste).map((content) => ({ key: key(), content }))] });

export function move(list, i, d) {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const copy = [...list];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

// `topics` of PUT /syllabus/subjects/:id. Topics still in the "Add topics" box count too; empty rows are left out.
export const toBody = (plan) =>
  plan
    .map(addPasted)
    .flatMap((m) => m.topics.filter((x) => x.content.trim()).map((x) => ({ ...(x.id ? { id: x.id } : {}), month: m.month, content: x.content.trim() })));
