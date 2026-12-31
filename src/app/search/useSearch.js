import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useGet, useSession } from '../../api/hooks';
import useInstall from '../../shared/hooks/useInstall';
import { useAuth } from '../AuthContext';
import { useYear } from '../YearContext';
import { TABS_OF, placesFor, tabsOf } from '../places';
import { guessesFor, questionsFor } from './ask';
import { isEmpty, merge, read } from './results';
import { findAmong, isIndian, latin, sound, wordsOf } from './words';

// The texts in the language on screen and, always, in English.
function useBoth() {
  const { t, i18n } = useTranslation();
  return useMemo(() => {
    const all = i18n.language === 'en' ? [t] : [t, i18n.getFixedT('en')];
    return { t, all, list: (key) => all.map((x) => x(key, { defaultValue: '' })).join(',') };
  }, [t, i18n]);
}
// Indian words also as they are typed with Latin letters: "hajri".
const both = (words) => (words.some(isIndian) ? [words, words.map((w) => (isIndian(w) ? sound(latin(w)) : w))] : [words]);
const phrases = (text) =>
  text
    .split(',')
    .map(wordsOf)
    .filter((w) => w.length)
    .flatMap(both);

// Who is searching: what this person may open, here and now.
export function useWho() {
  const { role, access, me } = useAuth();
  const { readOnly, selected } = useYear();
  const canInstall = Boolean(useInstall());
  // Teachers take the attendance of their own classes and enter the marks of their own subjects.
  const mine = useGet(role === 'teacher' ? '/today' : null).data?.data;
  return useMemo(() => {
    const now = { role, access, readOnly, yearId: selected?.id, schools: me.schools.length, canInstall };
    const classes = new Set(mine?.sections.map((s) => s.id));
    const taught = new Set(mine?.subjects.map((s) => s.sectionId));
    const subjects = new Set(mine?.subjects.map((s) => s.subjectId));
    return {
      ...now,
      tabs: (kind, x) => tabsOf(kind, { ...now, mine: classes.has(x.id), teaches: kind === 'subjects' ? subjects.has(x.id) : taught.has(x.id) }),
    };
  }, [role, access, readOnly, selected?.id, me, canInstall, mine]);
}

export function usePlaces(who) {
  const { all, list } = useBoth();
  return useMemo(() => {
    const places = placesFor(who);
    const words = new Map(
      places.map((p) => [
        p,
        {
          names: all.map((x) => x(p.name)).flatMap((name) => both(wordsOf(name))),
          place: [...(p.at ?? []), p.then].filter(Boolean).flatMap((k) => all.flatMap((x) => both(wordsOf(x(k))).flat())),
          extra: [
            ...phrases(list(`search.words.${p.id}`)),
            ...all.map((x) => [wordsOf(x(p.name)).join('')]), // "logout" for "Log out"
            ...(p.hint ? all.flatMap((x) => both(wordsOf(x(p.hint)))) : []),
          ],
        },
      ]),
    );
    const [fillers, kinds] = ['fillers', 'kinds'].map((k) => new Set(list(`search.${k}`).split(',').flatMap(wordsOf)));
    const answers = new Map(); // the same text is asked for several times: at once, and after a pause
    const find = (text) => {
      if (!answers.has(text)) answers.set(text, look(wordsOf(text)));
      return answers.get(text);
    };
    const look = (typed) => {
      // All words first; then without "how to"; then without "class", "student".
      const real = typed.filter((w) => !fillers.has(w));
      const named = real.filter((w) => !kinds.has(w));
      for (const asked of [typed, real, named]) {
        // The "5" that is left of "class 5" is no page.
        const found = asked === typed || asked.some((w) => w.length > 1) ? findAmong(places, asked, (p) => words.get(p)) : [];
        if (found.length) return found;
      }
      return [];
    };
    return { places, find };
  }, [who, all, list]);
}

// Everything in the school that is found for `text` (settled: a moment after the last letter). While a new question is on its
// way the old answer stays; an answer to an older question never comes after a newer one, because each text has its own.
export function useSchool(text, { sure }) {
  const { i18n } = useTranslation();
  const { all, list } = useBoth();
  const { schoolId, yearId } = useSession();
  const { role } = useAuth();
  const vocabulary = useMemo(() => {
    // "Class 5" does not ask for the class page of the 5.
    const classes = list('search.classes').split(',').flatMap(wordsOf);
    const ofClass = (w) => classes.some((c) => c.startsWith(w) || w.startsWith(c));
    return Object.entries(TABS_OF).flatMap(([kind, tabs]) =>
      tabs.map((tab) => ({
        kind,
        tab,
        words: [...all.map((t) => t(tab.name)), list(`search.tabs.${kind}.${tab.id}`)]
          .flatMap(wordsOf)
          .flatMap((w) => both([w]).flat())
          .filter((w) => tab.id !== 'page' || !ofClass(w)),
      })),
    );
  }, [all, list]);

  return useQuery({
    queryKey: ['/search', text, i18n.language, role, sure, schoolId ?? null, yearId ?? null],
    queryFn: async ({ signal }) => {
      const ask = async (questions, guessed) =>
        merge(await Promise.all(questions.map(async (q) => read((await api.get('/search', { q: q.text.slice(0, 100) }, { signal })).data, q, guessed))));
      const [first, second] = questionsFor(text, { fillers: list('search.fillers'), kinds: list('search.kinds'), same: list('search.same'), vocabulary });
      let found = await ask(first);
      if (isEmpty(found) && second.length) found = await ask(second);
      if (!isEmpty(found) || sure) return { found };
      // Nobody is called so, and no page either: is there somebody whose name is nearly this?
      const { words, tabs } = [...second, ...first].filter((q) => q.tabs).at(-1) ?? [...first, ...second].at(-1);
      const guesses = guessesFor(words).map((guess) => ({ text: guess, words, tabs }));
      if (!guesses.length) return { found };
      found = await ask(guesses, true);
      return { found, guessed: !isEmpty(found) };
    },
    enabled: [...text].length > 1,
    placeholderData: keepPreviousData,
    staleTime: 5000,
    gcTime: 60000,
    retry: false,
  });
}
