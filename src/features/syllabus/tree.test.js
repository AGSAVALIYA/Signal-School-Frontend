import { expect, test } from 'vitest';
import { addPasted, newChapter, toBody, toTree, unnamed } from './tree';

const chapters = [{ id: 1, name: 'Numbers', Topics: [{ id: 11, content: 'Counting', completion: {} }] }];

test('topics typed but not added yet are saved too', () => {
  const [c] = toTree(chapters);
  expect(toBody([{ ...c, paste: 'Tens\n\n  Hundreds ' }])).toEqual({
    chapters: [{ id: 1, name: 'Numbers', topics: [{ id: 11, content: 'Counting' }, { content: 'Tens' }, { content: 'Hundreds' }] }],
  });
});

test('list numbers and bullets from a pasted document are left out', () => {
  const c = addPasted({ ...newChapter(), paste: '1. Add\n2) Subtract\n• Multiply\n- Divide\n3 digit numbers\n2.5 litres' });
  expect(c.topics.map((x) => x.content)).toEqual(['Add', 'Subtract', 'Multiply', 'Divide', '3 digit numbers', '2.5 litres']);
  expect(new Set(c.topics.map((x) => x.key)).size).toBe(6);
});

test('an empty new chapter is ignored, one with topics needs a name', () => {
  const empty = newChapter();
  const lost = { ...newChapter(), paste: 'Shapes' };
  expect([...unnamed([empty, lost])]).toEqual([lost.key]);
  expect(toBody([empty]).chapters).toEqual([]);
});
