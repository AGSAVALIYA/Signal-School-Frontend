// The language a name is written in: its letters tell. Marathi and Hindi share theirs; then it is the one the app speaks.
export const languageOf = (name, reads) =>
  /\p{Script=Gujarati}/u.test(name) ? 'gu' : /\p{Script=Devanagari}/u.test(name) ? (reads === 'hi' ? 'hi' : 'mr') : 'en';

// The languages in which a name still can be written.
export const othersThan = (name, reads) => ['mr', 'hi', 'gu', 'en'].filter((l) => l !== languageOf(name, reads));

// What a form sends: only the boxes that are on the screen, null for an empty one.
export const namesToSend = (name, names, reads) => Object.fromEntries(othersThan(name, reads).map((l) => [l, names?.[l]?.trim() || null]));
