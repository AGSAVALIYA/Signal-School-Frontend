// What the marks screens share.
export const TERMS = ['S1', 'S2', 'ANNUAL'];

// The latest term with a result, whose report card opens first.
export const lastTerm = (reports) => [...TERMS].reverse().find((term) => reports?.some((r) => r.term === term && showResult(r)));

export const num = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v));

// The problem with one child's marks as an error code, or null. The same limits as the server's.
export function markProblem({ marks, maxMarks }) {
  const [m, max] = [num(marks), num(maxMarks)];
  if (m !== null && (m < 0 || m > 1000)) return { field: 'marks', code: 'INVALID' };
  if (max !== null && (max < 1 || max > 1000)) return { field: 'maxMarks', code: 'INVALID' };
  if (m !== null && max !== null && m > max) return { field: 'marks', code: 'MORE_THAN_MAX' };
  return null;
}

// "A", "42 / 50" or "A, 42 / 50"; empty when nothing was entered. Zero marks are marks.
export function showResult(r) {
  const m = num(r?.marks);
  const max = num(r?.maxMarks);
  return [r?.grade, m !== null && (max !== null ? `${m} / ${max}` : String(m))].filter(Boolean).join(', ');
}
