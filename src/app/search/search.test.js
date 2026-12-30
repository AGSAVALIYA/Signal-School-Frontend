import { describe, expect, it } from 'vitest';
import { alike, guessesFor, questionsFor } from './ask';
import { groupsOf, isEmpty, merge, read } from './results';
import { findAmong, fit, latin, marked, near, wordsOf } from './words';

describe('words', () => {
  it('are the same however they are written', () => {
    expect(wordsOf('Std 5A')).toEqual(wordsOf('std 5 a'));
    expect(wordsOf('हिन्दी')).toEqual(wordsOf('हिंदी'));
    expect(wordsOf('इयत्ता ५वी')).toEqual(['इयत्ता', '5']);
    expect(wordsOf('ધોરણ ૫').at(-1)).toBe('5');
    expect(wordsOf('José, 7th')).toEqual(['jose', '7']);
  });
  it('are read in Latin letters', () => {
    const names = { राहुल: 'rahul', सुनीता: 'sunita', अंजली: 'anjali', नरेंद्र: 'narendra', हाजरी: 'hajri', રાહુલ: 'rahul', કવિતા: 'kavita' };
    for (const [indian, name] of Object.entries(names)) expect(latin(indian)).toBe(name);
    expect(latin('पूजा', true)).toBe('pooja');
    expect(latin('दीपक', true)).toBe('deepak');
  });
  it('forgive a wrong, missing or swapped letter from 5 letters on', () => {
    for (const [typed, word] of [
      ['atendence', 'attendance'],
      ['passward', 'password'],
      ['holliday', 'holidays'],
      ['reprot', 'report'],
      ['pooja', 'puja'],
      ['certifcat', 'certificate'],
    ])
      expect(near(typed, word), typed).toBe(true);
    for (const [typed, word] of [
      ['mohan', 'month'],
      ['asha', 'esha'],
      ['staff', 'stands'],
      ['2026', '2025'],
    ])
      expect(near(typed, word), typed).toBe(false);
  });
  it('are marked in a name without cutting an Indian letter from its signs', () => {
    const hits = (name, typed) =>
      marked(name, wordsOf(typed))
        .filter((p) => p.hit)
        .map((p) => p.text);
    expect(hits('Rahul Ansari', 'an rah')).toEqual(['Rah', 'An']);
    expect(hits('उपस्थिति लें', 'उपस्')).toEqual(['उपस्थि']);
    expect(
      marked('Std 5 A', [])
        .map((p) => p.text)
        .join(''),
    ).toBe('Std 5 A');
  });
});

describe('the order of what is found', () => {
  const place = { names: [['weekly', 'holidays']], place: ['school', 'settings'], extra: [['sunday'], ['week', 'off', 'day']] };
  it('is name, beginning of the name, words in it, where it is, other words', () => {
    const rank = (typed) => fit(wordsOf(typed), place);
    expect([rank('weekly holidays'), rank('week'), rank('sunday'), rank('holidays weekly'), rank('school holidays')]).toEqual([0, 1, 1, 2, 3]);
    expect([rank('week off'), rank('off'), rank('settings'), rank('marks')]).toEqual([4, 5, 6, null]);
  });
  it('forgives a slip only in a word that nothing begins with', () => {
    const things = ['marks', 'march', 'attendance'];
    const found = (typed) => findAmong(things, [typed], (x) => ({ names: [[x]] })).map((r) => r.thing);
    expect(found('marks')).toEqual(['marks']);
    expect(found('atendance')).toEqual(['attendance']);
    expect(found('mmmmm')).toEqual([]);
    expect(found('zebra')).toEqual([]);
  });
});

describe('what the server is asked', () => {
  const texts = {
    fillers: 'how, to, the',
    kinds: 'class, madam',
    same: 'mathematics=math, गणित=math',
    vocabulary: [
      { kind: 'students', tab: 'health', words: ['health'] },
      { kind: 'students', tab: 'reportCard', words: ['report', 'card'] },
      { kind: 'sections', tab: 'marks', words: ['marks'] },
      { kind: 'subjects', tab: 'marks', words: ['marks'] },
    ],
  };
  const asked = (text) => questionsFor(text, texts).map((turn) => turn.map((q) => (q.tabs ? [q.text, q.tabs] : q.text)));
  it('leaves out what is in no name', () => {
    expect(asked('Rahul')).toEqual([['Rahul'], []]);
    expect(asked('sunita madam')).toEqual([['sunita madam'], ['sunita']]);
    expect(asked('how to')).toEqual([['how to'], []]);
    expect(asked('mathematics 5a')).toEqual([['mathematics 5a'], ['math 5a']]);
    expect(asked('class 5th')).toEqual([['class 5'], ['5']]);
    expect(asked('ss12')[1]).toContain('ss-12');
  });
  it('knows the words that name a tab', () => {
    expect(asked('asha health')[0]).toEqual(['asha health', ['asha', { students: 'health' }]]);
    expect(asked('report card asha')[0]).toEqual(['report card asha', ['asha', { students: 'reportCard' }]]);
    expect(asked('1a mar')[0][1]).toEqual(['1a', { sections: 'marks', subjects: 'marks' }]);
    expect(asked('health')[0]).toEqual(['health']); // the page, not a tab
    expect(asked('asha he')[0]).toEqual(['asha he']);
  });
  it('asks for names in both scripts', () => {
    expect(asked('पूजा')[0]).toEqual(['पूजा', 'puja', 'pooja']);
    expect(asked('गणित ५')[1]).toEqual(['math 5']);
  });
  it('finds a misspelled name by the part that is right', () => {
    expect(guessesFor(['rahool'])).toEqual(expect.arrayContaining(['rah', 'rahul']));
    expect(guessesFor(['anjli', 'naik'])).toContain('naik');
    expect(alike(['anjli', 'naik'], 'Anjali Naik')).toBe(true);
    expect(alike(['anjli', 'naik'], 'Geeta Naik')).toBe(false);
  });
});

describe('what the server found', () => {
  const topic = { id: 1, name: 'A visit', chapterId: 7, chapterName: 'Plants', subjectId: 3, subjectName: 'EVS', sectionName: 'Std 1 A' };
  const answer = {
    students: [
      { id: 1, name: 'Natasha More', grNumber: 'SS-1' },
      { id: 2, name: 'Asha Naik', grNumber: 'SS-2' },
    ],
    sections: [{ id: 5, name: 'Std 1 A' }],
    subjects: [{ id: 3, name: 'Art', sectionName: 'Std 1 A' }],
    topics: [topic, { ...topic, id: 2, name: 'Plants around us' }],
    holidays: [],
  };
  const question = (text, tabs) => ({ words: wordsOf(text), tabs });
  it('stands with the best group and the best match first', () => {
    const [first] = groupsOf(read(answer, question('asha')), []);
    expect(first.items.map((x) => x.name)).toEqual(['Asha Naik', 'Natasha More']);
    const groups = groupsOf(read({ ...answer, students: [] }, question('std 1 a')), [{ thing: { id: 'classes', name: 'x' }, rank: 1 }]);
    expect(groups.map((g) => g.kind)).toEqual(['sections', 'places']);
  });
  it('shows one chapter instead of all its topics, and no lesson for the "a" of a class', () => {
    expect(read(answer, question('plants')).topics.map((x) => [x.chapter, x.name])).toEqual([
      [true, 'Plants'],
      [undefined, 'Plants around us'],
    ]);
    expect(read(answer, question('1 a'))).toMatchObject({ subjects: [], topics: [] });
  });
  it('keeps to those who have the tab that was named', () => {
    const found = read(answer, question('asha', { students: { id: 'health' } }));
    expect(found.students[1].tab).toEqual({ id: 'health' });
    expect(found.sections).toEqual([]);
    expect(isEmpty(read({}, question('x')))).toBe(true);
  });
  it('names nobody twice, and guesses only when nothing fits', () => {
    const both = merge([read(answer, question('asha')), read(answer, question('asha', { students: { id: 'health' } }))]);
    expect(both.students).toHaveLength(2);
    const guess = read({ students: [{ id: 9, name: 'Ashok' }] }, question('ashuk'), true);
    expect(groupsOf(guess, [{ thing: { id: 'marks' }, rank: 2 }]).map((g) => g.kind)).toEqual(['places']);
    expect(groupsOf(guess, [])[0].items[0].name).toBe('Ashok');
  });
});
