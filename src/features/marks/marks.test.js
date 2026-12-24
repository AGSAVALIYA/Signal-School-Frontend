import { describe, expect, it } from 'vitest';
import { changedRows, lastTerm, markProblem, showResult, withChanges } from './marks';

describe('marks', () => {
  it('finds the rows that are not saved yet, and puts them back', () => {
    const saved = [
      { enrollmentId: 1, name: 'Asha', marks: 5, maxMarks: 50, grade: null, remarks: null },
      { enrollmentId: 2, name: 'Bala', marks: null, maxMarks: 50, grade: null, remarks: null },
    ];
    expect(changedRows(saved, saved)).toBeNull();
    expect(changedRows([{ ...saved[0], grade: '' }, saved[1]], saved)).toBeNull(); // typed and deleted again
    const changes = changedRows([saved[0], { ...saved[1], marks: '45-' }], saved);
    expect(changes).toEqual({ 2: { grade: null, marks: '45-', maxMarks: 50, remarks: null } });
    expect(withChanges(saved, changes)[1]).toEqual({ ...saved[1], marks: '45-' });
  });

  it('opens the report card of the latest term with a result', () => {
    expect(lastTerm(null)).toBeUndefined();
    expect(
      lastTerm([
        { term: 'S2', marks: 0, maxMarks: 50 },
        { term: 'ANNUAL', marks: null, grade: null },
        { term: 'S1', grade: 'A' },
      ]),
    ).toBe('S2');
  });

  it('finds what the server would refuse, and in which box', () => {
    expect(markProblem({ marks: '60', maxMarks: 50 })).toEqual({ field: 'marks', code: 'MORE_THAN_MAX' });
    expect(markProblem({ marks: '-1', maxMarks: '' })).toEqual({ field: 'marks', code: 'INVALID' });
    expect(markProblem({ marks: '45-', maxMarks: 50 })).toEqual({ field: 'marks', code: 'INVALID' });
    expect(markProblem({ marks: '४५', maxMarks: '4e' })).toEqual({ field: 'maxMarks', code: 'INVALID' });
    expect(markProblem({ marks: '', maxMarks: '0' })).toEqual({ field: 'maxMarks', code: 'INVALID' });
    expect(markProblem({ marks: 0, maxMarks: 50 })).toBeNull();
    expect(markProblem({ marks: '', maxMarks: '' })).toBeNull();
  });

  it('shows a result, and zero marks are a result', () => {
    expect(showResult({ grade: null, marks: 0, maxMarks: 50 })).toBe('0 / 50');
    expect(showResult({ grade: 'A', marks: 42, maxMarks: null })).toBe('A, 42');
    expect(showResult({ grade: null, marks: null, maxMarks: 50 })).toBe('');
    expect(showResult(undefined)).toBe('');
  });
});
