import { expect, test } from 'vitest';
import { addClass, decide, fromPreview, fromUnplaced, sameNames, withFreshChildren, withoutClass } from './plan';

const grades = [
  { id: 1, nextGradeId: 2 },
  { id: 2, nextGradeId: 3 },
  { id: 3, isFinal: true },
];
const child = (enrollmentId, fromSectionId, targetKey) => ({ enrollmentId, fromSectionId, action: 'promote', targetKey });
const preview = {
  sourceYearId: 7,
  sections: [
    { key: 'src-10', sourceId: 10, gradeId: 1, name: 'Std 1', include: true },
    { key: 'src-20', sourceId: 20, gradeId: 2, name: 'Std 2', include: true },
  ],
  promotions: [child(100, 10, 'src-20'), child(200, 20, null)],
};
const plan = fromPreview(preview, { name: '2026-27' });

test('changing one’s mind brings the suggested class back', () => {
  const left = decide(plan.promotions[0], { action: 'leave' });
  expect(left).toMatchObject({ action: 'leave', targetKey: null, reason: 'migrated' });
  expect(decide(left, { action: 'promote' })).toMatchObject({ targetKey: 'src-20', reason: null });
  expect(decide(left, { action: 'detain' })).toMatchObject({ targetKey: 'src-10', reason: null });
});

test('a class added by hand takes the children who had no next class', () => {
  expect(withoutClass(plan.promotions, plan.sections).map((p) => p.enrollmentId)).toEqual([200]);
  const next = addClass(plan, { key: 'new-1', gradeId: 3, name: 'Std 3', include: true }, grades);
  expect(next.promotions.map((p) => p.targetKey)).toEqual(['src-20', 'new-1']);
  expect(withoutClass(next.promotions, next.sections)).toEqual([]);
  // … and the subjects of the class they come from.
  expect(next.sections.at(-1)).toMatchObject({ sourceId: null, likeId: 20 });
  expect(addClass(next, { key: 'new-2', gradeId: 1, name: 'Std 1 B', include: true }, grades).sections.at(-1).likeId).toBe(10);
});

test('unticked classes count neither as a target nor as a double name', () => {
  const sections = [{ ...plan.sections[0], name: 'Std 2' }, plan.sections[1]];
  expect([...sameNames(sections)]).toEqual(['Std 2']);
  const unticked = [sections[0], { ...sections[1], include: false }];
  expect(sameNames(unticked).size).toBe(0);
  expect(withoutClass(plan.promotions, unticked)).toHaveLength(2);
});

test('children who came or left meanwhile are merged without losing choices', () => {
  const chosen = { ...plan, promotions: [decide(plan.promotions[0], { action: 'detain' }), plan.promotions[1]] };
  expect(withFreshChildren(chosen, preview)).toBeNull();
  const fresh = withFreshChildren(chosen, { ...preview, promotions: [preview.promotions[0], child(300, 10, 'src-20')] });
  expect(fresh.promotions.map((p) => [p.enrollmentId, p.action])).toEqual([
    [100, 'detain'],
    [300, 'promote'],
  ]);
});

test('a class that only the new children need is added, unless there is one of that level', () => {
  const made = { key: 'new-3', sourceId: null, likeId: 20, gradeId: 3, name: 'Std 3', include: true };
  const came = { ...preview, sections: [...preview.sections, made], promotions: [...preview.promotions, child(400, 20, 'new-3')] };
  const fresh = withFreshChildren(plan, came);
  expect(fresh.sections.at(-1)).toEqual(made);
  expect(withoutClass(fresh.promotions, fresh.sections).map((p) => p.enrollmentId)).toEqual([200]);
  const byHand = addClass(plan, { key: 'new-x', gradeId: 3, name: 'Std 3', include: true }, grades);
  expect(withFreshChildren(byHand, came).sections).toHaveLength(3);
});

test('children without a class choose among the classes of the year', () => {
  const list = fromUnplaced({
    sections: [
      { key: '31', gradeId: 1, name: 'Std 1' },
      { key: '32', gradeId: 2, name: 'Std 2' },
    ],
    promotions: [
      { ...child(100, 10, '32'), stayKey: '31' },
      { ...child(200, 20, null), action: 'graduate', stayKey: '32' },
      { ...child(300, 10, '31'), action: 'detain', stayKey: '31', forNextYear: true },
    ],
  });
  expect(withoutClass(list.promotions, list.sections)).toEqual([]);
  expect(decide(list.promotions[0], { action: 'detain' }).targetKey).toBe('31');
  expect(decide(list.promotions[1], { action: 'detain' }).targetKey).toBe('32');
  // No next class is known for these two: it has to be chosen.
  expect(decide(list.promotions[1], { action: 'promote' }).targetKey).toBeNull();
  expect(decide(list.promotions[2], { action: 'promote' }).targetKey).toBeNull();
});
