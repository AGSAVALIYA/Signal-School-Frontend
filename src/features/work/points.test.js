import { describe, expect, it } from 'vitest';
import { pointName, pointsFor, problemOf, toBody } from './points';

const t = (key) => ({ 'work.points.goals': 'Goals', 'work.points.parents': 'Parents' })[key] ?? key;

describe('the points of the monthly review', () => {
  it('have a name in the language of the reader, or the one of the trust', () => {
    expect(
      [
        { key: 'goals', name: null },
        { key: 'goals', name: 'Our goals' },
        { key: 'p1', name: 'On time' },
      ].map((p) => pointName(t, p)),
    ).toEqual(['Goals', 'Our goals', 'On time']);
  });
  it('show a removed one only where it was used', () => {
    const list = [{ key: 'goals' }, { key: 'parents', removed: true }];
    expect(pointsFor(list, { points: {} }).map((p) => p.key)).toEqual(['goals']);
    expect(pointsFor(list, { points: { parents: { rating: 2 } } }).map((p) => p.key)).toEqual(['goals', 'parents']);
  });
  it('are the seven in a report from before there was a choice', () => {
    expect(pointsFor(undefined, { points: {} })).toHaveLength(7);
  });
  it('are sent with a name only where it is an own one', () => {
    const list = [
      { key: 'n1', isNew: true, text: ' On time ' },
      { key: 'goals', text: 'Goals' },
      { key: 'parents', text: 'Talks to parents' },
    ];
    expect(toBody(t, list)).toEqual([
      { key: null, name: 'On time' },
      { key: 'goals', name: null },
      { key: 'parents', name: 'Talks to parents' },
    ]);
    expect(problemOf(list)).toBeNull();
  });
  it('need a name, each its own', () => {
    expect(problemOf([])).toBe('REQUIRED');
    expect(
      problemOf([
        { key: 'goals', text: 'Goals' },
        { key: 'n', isNew: true, text: ' ' },
      ]),
    ).toBe('REQUIRED');
    expect(
      problemOf([
        { key: 'goals', text: 'Goals' },
        { key: 'n', isNew: true, text: 'goals ' },
      ]),
    ).toBe('DUPLICATE');
  });
});
