import { fold, isIndian, latin, near, wordsOf } from './words';

// What the server is asked for a typed text. It wants every word to begin a word of a name, so what is in no name is left out:
// "how to", "of", a word that names a tab ("asha health"), then those that only say what kind of thing is meant ("class 5").
// A question is { text, words, tabs }: `tabs` are the tabs that were named, one per kind of thing.

const EDGES = /^[^\p{L}\p{N}+]+|[^\p{L}\p{M}\p{N}]+$/gu;
const listOf = (text) => text.split(',').map((x) => x.trim());

// "Std 5A" → [{ typed: 'Std', parts: ['std'] }, { typed: '5A', parts: ['5', 'a'] }]
const split = (text) =>
  text
    .split(/\s+/)
    .map((x) => x.replace(EDGES, ''))
    .map((x) => ({ typed: /\p{N}/u.test(x) ? fold(x) : x, parts: wordsOf(x) }))
    .filter((w) => w.parts.length);
const without = (words, set) => {
  const left = words.filter((w) => !set.has(w.parts.join('')));
  return left.length ? left : words;
};

// `vocabulary`: [{ kind, tab, words }]. One word may name the tabs of several kinds (the marks of a class and of a subject), and
// several words one tab ("report card") or two of the same thing ("geeta old marks"), of which the first word counts.
function tabIn(words, vocabulary) {
  const names = (known, w) => w.parts.length === 1 && [...w.parts[0]].length > 2 && known.some((k) => k.startsWith(w.parts[0]));
  const kinds = {};
  for (const { kind, tab, words: known } of vocabulary) {
    const at = words.flatMap((w, i) => (names(known, w) ? [i] : []));
    if (at.length) (kinds[kind] ??= []).push({ tab, at });
  }
  const named = Object.entries(kinds).map(([kind, tabs]) => {
    const [best] = [...tabs].sort((a, b) => b.at.length - a.at.length || a.at[0] - b.at[0]);
    return { kind, tab: best.tab, at: new Set(tabs.flatMap((x) => x.at)) };
  });
  if (!named.length) return null;
  const { at } = named.reduce((a, b) => (b.at.size > a.at.size ? b : a));
  if (at.size === words.length) return null;
  return {
    tabs: Object.fromEntries(named.filter((x) => x.at.size === at.size && [...at].every((i) => x.at.has(i))).map((x) => [x.kind, x.tab])),
    rest: words.filter((_, i) => !at.has(i)),
  };
}

// A register number is SS-12 in the school's list; people type "ss 12" or "ss12".
const registerNumber = (words) => {
  const [, letters, digits] =
    words
      .map((w) => w.typed)
      .join(' ')
      .match(/^(\p{L}{1,4}) ?(\d+)$/u) ?? [];
  return digits ? [`${letters}-${digits}`] : [];
};

// `kinds`, `fillers` and `same` are lists of words in the texts of the languages; `same`: "mathematics=maths, …".
export function questionsFor(text, { fillers, kinds, same, vocabulary }) {
  const words = without(split(text), new Set(listOf(fillers).map(fold)));
  const generic = new Set(listOf(kinds).map(fold));
  const others = new Map(
    listOf(same)
      .map((x) => x.split('='))
      .map(([typed, name]) => [wordsOf(typed).join(''), name]),
  );
  const tab = tabIn(words, vocabulary);
  const seen = new Set();
  const ask = (list, tabs, spell = (w) => w.typed) => {
    const asked = list.map(spell).join(' ');
    const key = `${asked}${tabs ? ' +' : ''}`;
    if (!asked || seen.has(key)) return [];
    seen.add(key);
    return [{ text: asked, words: wordsOf(asked), tabs }];
  };
  // In a school some names are written with Indian letters and some with Latin ones: राहुल is "rahul", पूजा "puja" and "pooja".
  const inLatin = [false, true].map(
    (long) =>
      ({ typed }) =>
        isIndian(typed) ? latin(typed, long) : typed,
  );
  // Another word for the same: "mathematics" is "maths" in the list of subjects; and "std5" is "std 5".
  const other = (w) =>
    others.get(w.parts.join('')) ??
    [...others].find(([typed]) => near(w.parts.join(''), typed))?.[1] ??
    (/^\p{L}+\d+$/u.test(w.typed) ? w.parts.join(' ') : inLatin[0](w));

  const lists = tab ? [[without(tab.rest, generic), tab.tabs], [words]] : [[words]];
  const first = [...[...lists].reverse().flatMap(([list, tabs]) => ask(list, tabs)), ...inLatin.flatMap((spell) => ask(lists[0][0], lists[0][1], spell))];
  const second = lists.flatMap(([list, tabs]) => {
    const named = without(list, generic);
    return [
      ...ask(named, tabs),
      ...inLatin.flatMap((spell) => ask(named, tabs, spell)),
      ...ask(named, tabs, other),
      ...registerNumber(named).flatMap((typed) => ask([{ typed }], tabs)),
    ];
  });
  return [first, second];
}

// Nobody is called so: perhaps one letter is wrong. It spoils one half of its word, and the other half still finds the name.
// `alike` then tells which of those found can be meant.
const HEARD = [
  ['ee', 'i'],
  ['i', 'ee'],
  ['oo', 'u'],
  ['u', 'oo'],
  ['aa', 'a'],
  ['ph', 'f'],
  ['f', 'ph'],
  ['w', 'v'],
  ['v', 'w'],
  ['z', 'j'],
  ['sh', 's'],
];
const AT_ONCE = 8;
export function guessesFor(words) {
  const pieces = (w) => {
    const half = Math.max(3, Math.ceil(w.length / 2));
    const spelled = HEARD.filter(([from]) => w.includes(from)).map(([from, to]) => w.replace(from, to));
    return [w.slice(0, half), w.slice(-Math.max(3, w.length - half)), ...spelled];
  };
  const wrong = words.flatMap((w, i) => (w.length > 3 && !/\d/.test(w) ? [i] : []));
  const each = Math.floor(AT_ONCE / wrong.length);
  return [
    ...new Set(
      wrong.flatMap((i) => {
        const others = words.filter((_, j) => j !== i).join(' ');
        return [...(others ? [others] : []), ...pieces(words[i]).map((p) => `${others} ${p}`.trim())].slice(0, each);
      }),
    ),
  ];
}
export function alike(words, name) {
  const all = wordsOf(latin(name));
  return words.every((x) => all.some((w) => w.startsWith(x) || near(x, w, 1)));
}
