import { describe, expect, it } from 'vitest';
import { typedNumber } from './number';

describe('typedNumber', () => {
  it('reads numbers as people type them, also with the digits of their language', () => {
    expect([' 45 ', '42.5', '42,5', '4.', '.5', '-1', '४५', '૪૫.૫', 7].map(typedNumber)).toEqual([45, 42.5, 42.5, 4, 0.5, -1, 45, 45.5, 7]);
  });

  it('tells "nothing" from "not a number", so that a slip is never saved as an empty mark', () => {
    expect(['', '  ', null, undefined].map(typedNumber)).toEqual([null, null, null, null]);
    expect(['45-', '4e', '4 5', 'A', '1.2.3'].map(typedNumber)).toEqual([NaN, NaN, NaN, NaN, NaN]);
  });
});
