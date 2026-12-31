import { expect, test } from 'vitest';
import { addPasted, byClass, toBody, toMonths, together } from './plan';

const topics = [
  { id: 11, month: 6, content: 'Counting', completedOn: '2026-06-20' },
  { id: 12, month: 7, content: 'Tables' },
];

test('the editor has every month, and topics typed but not added yet are saved too', () => {
  const [june, july, august] = toMonths([6, 7, 8], topics);
  expect(june.topics).toMatchObject([{ id: 11, locked: true }]);
  expect(august.topics).toEqual([]);
  expect(toBody([june, { ...july, paste: 'Tens\n\n  Hundreds ' }, august])).toEqual([
    { id: 11, month: 6, content: 'Counting' },
    { id: 12, month: 7, content: 'Tables' },
    { month: 7, content: 'Tens' },
    { month: 7, content: 'Hundreds' },
  ]);
});

test('list numbers and bullets from a pasted document are left out', () => {
  const [m] = toMonths([6], []);
  const { topics: got } = addPasted({ ...m, paste: '1. Add\n2) Subtract\n• Multiply\n- Divide\n3 digit numbers\n2.5 litres' });
  expect(got.map((x) => x.content)).toEqual(['Add', 'Subtract', 'Multiply', 'Divide', '3 digit numbers', '2.5 litres']);
  expect(new Set(got.map((x) => x.key)).size).toBe(6);
});

test('the same subject in several classes is one group, and the same topic one line', () => {
  const subject = (id, sectionName, name, contents) => ({
    id,
    name,
    sectionId: id * 10,
    sectionName,
    mine: true,
    topics: contents.map((content, i) => ({ id: id * 100 + i, content })),
  });
  const [maths, art] = together([
    subject(1, 'Std 1', 'Maths', ['Add', 'Shapes']),
    subject(2, 'Std 1', 'Art', []),
    subject(3, 'Std 2', 'maths', ['add ', 'Tables']),
  ]);
  expect(maths.classes.map((c) => c.name)).toEqual(['Std 1', 'Std 2']);
  expect(maths.lines.map((l) => [l.content, l.items.map((x) => x.sectionName)])).toEqual([
    ['Add', ['Std 1', 'Std 2']],
    ['Shapes', ['Std 1']],
    ['Tables', ['Std 2']],
  ]);
  expect(art).toMatchObject({ name: 'Art', lines: [] });
});

test('the subjects of a class add up', () => {
  const row = (subjectId, n) => ({ sectionId: 1, sectionName: 'Std 1', children: 5, subjectId, monthTotal: n, monthDone: 1, late: 2, total: 9, done: 3 });
  expect(byClass([row(1, 4), row(2, 6)])).toEqual([{ id: 1, name: 'Std 1', children: 5, monthTotal: 10, monthDone: 2, late: 4, total: 18, done: 6 }]);
});
