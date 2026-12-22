import { describe, expect, it } from 'vitest';
import { lastTerm, markProblem, num, showResult } from './marks';

describe('marks', () => {
  it('reads empty boxes as "nothing entered", not as zero', () => {
    expect([num(''), num(null), num(undefined), num('0'), num('42.5')]).toEqual([null, null, null, 0, 42.5]);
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
