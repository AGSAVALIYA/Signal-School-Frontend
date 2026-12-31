// The subjects a teacher has this month, one line for each name: Maths of Std 3 and of Std 4 are taught together.
// rows: those of GET /today. What is still open comes first; subjects without a topic this month are left out.
export function monthOf(rows) {
  const lines = new Map();
  for (const r of rows) {
    if (!r.monthTotal) continue;
    const key = r.subjectName.trim().toLowerCase();
    const x = lines.get(key) ?? { key, name: r.subjectName, classes: [], done: 0, total: 0 };
    lines.set(key, { ...x, classes: [...x.classes, r.sectionName], done: x.done + r.monthDone, total: x.total + r.monthTotal });
  }
  const all = [...lines.values()];
  const sum = (k) => all.reduce((n, x) => n + x[k], 0);
  return { lines: all.sort((a, b) => Number(a.done >= a.total) - Number(b.done >= b.total)), done: sum('done'), total: sum('total') };
}
