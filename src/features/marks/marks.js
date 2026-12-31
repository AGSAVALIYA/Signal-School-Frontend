import { typedNumber } from '../../shared/utils/number';

// What the marks screens share.
export const TERMS = ['S1', 'S2', 'ANNUAL'];
export const RESULT_TERMS = [...TERMS, 'YEAR']; // to look at: all terms together as well

// The latest term with a result, whose report card opens first.
export const lastTerm = (reports) => [...TERMS].reverse().find((term) => reports?.some((r) => r.term === term && showResult(r)));

// The problem with one child's marks as an error code, or null. The same limits as the server's.
export function markProblem({ marks, maxMarks }) {
  const [m, max] = [typedNumber(marks), typedNumber(maxMarks)];
  if (m !== null && !(m >= 0 && m <= 1000)) return { field: 'marks', code: 'INVALID' };
  if (max !== null && !(max >= 1 && max <= 1000)) return { field: 'maxMarks', code: 'INVALID' };
  if (m !== null && max !== null && m > max) return { field: 'marks', code: 'MORE_THAN_MAX' };
  return null;
}

// "A", "42 / 50" or "A, 42 / 50"; empty when nothing was entered. Zero marks are marks.
export function showResult(r) {
  const m = r?.marks ?? null;
  const max = r?.maxMarks ?? null;
  return [r?.grade, m !== null && (max !== null ? `${m} / ${max}` : String(m))].filter(Boolean).join(', ');
}

// The rows that differ from what is saved, as { enrollmentId: { grade, … } }, to keep them and put them back.
const FIELDS = ['grade', 'marks', 'maxMarks', 'remarks'];
export function changedRows(rows, saved) {
  const before = new Map(saved.map((r) => [r.enrollmentId, r]));
  const same = (r) => FIELDS.every((k) => (r[k] ?? '') === (before.get(r.enrollmentId)?.[k] ?? ''));
  const changed = rows.filter((r) => !same(r)).map((r) => [r.enrollmentId, Object.fromEntries(FIELDS.map((k) => [k, r[k] ?? null]))]);
  return changed.length ? Object.fromEntries(changed) : null;
}
export const withChanges = (rows, changes) => rows.map((r) => (changes[r.enrollmentId] ? { ...r, ...changes[r.enrollmentId] } : r));
