import { expect, test } from 'vitest';
import { finder } from './links';

const book = {
  id: 1,
  ready: true,
  levels: ['Std 1', 'Std 2'],
  contents: [
    { page: 4, title: 'June', month: 6, subjects: ['Maths'] },
    { page: 5, title: 'June', month: 6, subjects: ['English'] },
    { page: 26, title: 'Maths', subjects: ['Maths'], topics: ['Working in groups'] },
    { page: 30, title: 'English', subjects: ['English'], topics: ['Working in groups', 'Grammar'] },
  ],
};
const page = (x) => finder([{ ...book, id: 9, ready: false }, book])({ level: 'std 2', month: 6, ...x })?.page;

test('a topic leads to the page that explains it, for its own subject', () => {
  expect(page({ subject: 'Maths', content: 'Working in  groups.' })).toBe(26);
  expect(page({ subject: 'English', content: 'working in groups' })).toBe(30);
});

test('without an explanation it leads to the month, and nowhere for another class', () => {
  expect(page({ subject: 'English', content: 'Letters' })).toBe(5);
  expect(page({ subject: 'Maths' })).toBe(4);
  expect(page({ subject: 'Maths', month: 7, content: 'Shapes' })).toBe(undefined);
  expect(page({ level: 'Std 5', subject: 'Maths' })).toBe(undefined);
});
