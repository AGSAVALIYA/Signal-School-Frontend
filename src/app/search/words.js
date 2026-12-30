// Words as people type them, in four languages and two scripts: without capitals and accents, with the spellings that sound the
// same taken as one, and with a wrong letter forgiven.

// Gujarati letters stand in Unicode in the same order as those of Hindi and Marathi, 0x180 further on: one table for both.
const FROM_GUJARATI = /[\u0a80-\u0aff]/g;
const SPELLINGS = [
  [/[\u093c\u200b-\u200d\ufeff]/g, ''], // the dot under ज़, joiners that nobody sees
  [/[ङञणनम]\u094d(?=[क-ह])|\u0901/g, '\u0902'], // हिन्दी, हिंदी
  [/ी/g, 'ि'],
  [/ू/g, 'ु'],
  [/ई/g, 'इ'],
  [/ऊ/g, 'उ'],
  [/ष/g, 'श'],
  [/ॉ/g, 'ा'], // डॉक्टर, डाक्टर
  [/ऑ/g, 'आ'],
  [/[०-९]/g, (d) => d.charCodeAt(0) - 0x966],
  [/(\d)(?:st|nd|rd|th|विं|वि|वें|वा|मुं|मि|मा)(?![\p{L}\p{M}])/gu, '$1'], // 5th, 5वीं
];
export const fold = (text) =>
  SPELLINGS.reduce(
    (s, [from, to]) => s.replace(from, to),
    String(text ?? '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(FROM_GUJARATI, (c) => String.fromCharCode(c.charCodeAt(0) - 0x180)),
  );

// "Std 5A" and "std 5 a" are the same three words.
export const wordsOf = (text) => fold(text).match(/\p{N}+|[\p{L}\p{M}]+/gu) ?? [];

// --- Indian letters in Latin ones: राहुल is "rahul", छुट्टी is "chhutti" --------------------------------------------------
const pairs = (from, to) => Object.fromEntries([...from].map((c, i) => [c, to.split(' ')[i]]));
const CONSONANTS = pairs('कखगघङचछजझञटठडढणतथदधनपफबभमयरलळवशषसह', 'k kh g gh n ch chh j jh n t th d dh n t th d dh n p ph b bh m y r l l v sh sh s h');
const VOWELS = pairs('अआइईउऊऋएऐओऔऍॲऑ', 'a a i i u u ri e ai o au e a o');
// The last two stand for a long i and u in a name that is written with them: दीपक as "deepak".
const SIGNS = pairs('ािीुूृेैोौॉॅॢॣ', 'a i i u u ri e ai o au o e ee oo');
const NASAL = pairs('ंँः', 'n n h');
const INDIAN = /[\u0900-\u097f\u0a80-\u0aff]/;
export const isIndian = (text) => INDIAN.test(text);

function latinWord(word) {
  const out = []; // pieces of sound; '*' is the "a" that is not written, spoken only in some places
  const letters = [...word];
  letters.forEach((c, i) => {
    if (CONSONANTS[c]) out.push(CONSONANTS[c], ...(letters[i + 1] in SIGNS || letters[i + 1] === '\u094d' ? [] : ['*']));
    else if (c !== '\u094d') out.push(VOWELS[c] ?? SIGNS[c] ?? NASAL[c] ?? c);
  });
  const vowel = (s) => s !== undefined && /^[aeiou]/.test(s);
  const consonant = (s) => s !== undefined && s !== '*' && !vowel(s);
  return out
    .map((s, i) => {
      if (s !== '*') return s;
      if (i === out.length - 1) return i > 1 && consonant(out[i - 2]) ? 'a' : ''; // दीपक without, चंद्र with it
      const between = (vowel(out[i - 2]) || out[i - 2] === '*') && consonant(out[i + 1]) && vowel(out[i + 2]);
      return between ? '' : 'a'; // हाजरी is "hajri"
    })
    .join('');
}
export const latin = (text, long = false) =>
  wordsOf(long ? text.replace(/[ीી](?=[\p{L}\p{M}])/gu, 'ॢ').replace(/[ूૂ]/g, 'ॣ') : text)
    .map((w) => (isIndian(w) ? latinWord(w) : w))
    .join(' ');

// --- Nearly right ---------------------------------------------------------------------------------------------------
// Names are written as they are heard: Deepak and Dipak, Pooja and Puja.
const SOUNDS = [
  [/ee/g, 'i'],
  [/oo/g, 'u'],
  [/ph/g, 'f'],
  [/w/g, 'v'],
  [/z/g, 'j'],
  [/y/g, 'i'], // Nayak, Naik
  [/x/g, 'ks'],
  [/chh/g, 'ch'],
  [/([^\d])\1+/g, '$1'],
];
export const sound = (word) => SOUNDS.reduce((s, [from, to]) => s.replace(from, to), word);

// How many letters must be changed, added, left out or swapped to turn `a` into the beginning of `b`.
function slipsTo(a, b) {
  let before = null;
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (before && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row;
    row = next;
  }
  return Math.min(...row);
}
const allowed = (n) => (n < 5 ? 0 : n < 8 ? 1 : 2);

// "atendence" begins like "attendance": from 5 letters on one slip is forgiven, from 8 on two.
// `more`: one letter more, for the last try.
export function near(typed, word, more = 0) {
  if (typed.length < 4 || /\d/.test(typed)) return false;
  const [a, b] = [sound(typed), sound(word)];
  const slips = allowed(Math.min(typed.length, a.length) + more);
  if (Math.min(a.length, b.length) < 3 || a.length - b.length > slips) return false;
  // Quick: hundreds of words are compared at every letter. Two words that share none of their first letters are no slip.
  if (a[0] !== b[0] && a[1] !== b[1] && a[0] !== b[1] && a[1] !== b[0]) return false;
  return slipsTo(a, b) <= slips;
}

// --- How well something answers what was typed ----------------------------------------------------------------------
const starts = (word, typed) => word.startsWith(typed) || (typed.length > 3 && sound(typed).length > 2 && word.startsWith(sound(typed)));
const every = (typed, words, like) => typed.every((x) => words.some((w) => like(w, x)));
const beginsWith = (typed, words, like) => typed.length <= words.length && typed.every((x, i) => (i < typed.length - 1 ? words[i] === x : like(words[i], x)));

// 0: this is its name. 1: its name begins so, or it is also called exactly so. 2: all words are in its name. 3: in its name and where it stands. 4: one of its
// other words begins so. 5: in any of its words. 6: only where it stands. null: not at all.
// `names`: the words of its name, once per language; `place`: of where it stands; `extra`: other words for it, each a list.
export function fit(typed, { names, place = [], extra = [] }, like = starts) {
  if (!typed.length) return null;
  if (names.some((n) => n.join() === typed.join())) return 0;
  if (names.some((n) => beginsWith(typed, n, like)) || extra.some((e) => e.join() === typed.join())) return 1;
  if (names.some((n) => every(typed, n, like))) return 2;
  const name = names.flat();
  const inName = typed.some((x) => name.some((w) => like(w, x)));
  if (inName && every(typed, [...name, ...place], like)) return 3;
  if (extra.some((e) => beginsWith(typed, e, like))) return 4;
  const others = extra.flat();
  if ((inName || typed.some((x) => others.some((w) => like(w, x)))) && every(typed, [...name, ...place, ...others], like)) return 5;
  return every(typed, place, like) ? 6 : null;
}
export const NEARLY = 7; // added to the rank of what was found with a forgiven slip

// The best of `things` first: [{ thing, rank }]. A slip is forgiven only in words that nothing here begins with, so that a
// right word never brings wrong things along. `wordsFor(thing)` → { names, place, extra }.
export function findAmong(things, typed, wordsFor) {
  const all = things.map((thing) => ({ thing, words: wordsFor(thing) }));
  const ranked = (like, add) =>
    all
      .map(({ thing, words }) => ({ thing, rank: fit(typed, words, like) }))
      .filter((r) => r.rank !== null)
      .map((r) => ({ ...r, rank: r.rank + add }))
      // Equal ones: what is reached at once before what belongs to a child or class (`first`), else in the order given.
      .sort((a, b) => a.rank - b.rank || Boolean(a.thing.first) - Boolean(b.thing.first));
  const found = ranked(starts, 0);
  if (found.length) return found;
  const known = new Set(all.flatMap(({ words: w }) => [...w.names, ...(w.extra ?? [])].flat().concat(w.place ?? [])));
  const odd = new Set(typed.filter((x) => ![...known].some((w) => starts(w, x))));
  if (!odd.size) return [];
  const nearly = new Map([...odd].map((x) => [x, new Set([...known].filter((w) => near(x, w)))]));
  if ([...nearly.values()].some((words) => !words.size)) return [];
  return ranked((w, x) => starts(w, x) || Boolean(nearly.get(x)?.has(w)), NEARLY);
}

// --- The letters that were typed, in a name --------------------------------------------------------------------------
// [{ text, hit }]: a letter and its signs are never cut in two, or an Indian word falls apart.
export function marked(text, typed) {
  const parts = [];
  const add = (piece, hit) => piece && (parts.at(-1)?.hit === hit ? (parts.at(-1).text += piece) : parts.push({ text: piece, hit }));
  for (const [piece] of String(text).matchAll(/\p{N}+|[\p{L}\p{M}\u200c\u200d]+|[^\p{L}\p{M}\p{N}\u200c\u200d]+/gu)) {
    const word = fold(piece);
    const best = typed.filter((x) => word.startsWith(x)).sort((a, b) => b.length - a.length)[0];
    let end = 0;
    if (best) {
      while (end < piece.length && !fold(piece.slice(0, end)).startsWith(best)) end += 1;
      while (end < piece.length && (/\p{M}|[\u200c\u200d]/u.test(piece[end]) || /[\u094d\u0acd]/.test(piece[end - 1]))) end += 1;
    }
    add(piece.slice(0, end), true);
    add(piece.slice(end), false);
  }
  return parts;
}
