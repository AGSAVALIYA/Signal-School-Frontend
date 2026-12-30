import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Alert, Box, Button, CircularProgress, IconButton, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useSession } from '../api/hooks';
import AppDialog from '../shared/components/AppDialog';
import { Rows, Section } from '../shared/components/pieces';
import useDesktop from '../shared/hooks/useDesktop';
import { I } from '../theme/icons';
import { TABS_OF, oftenNeeded } from './places';
import Result from './search/Result';
import { recent, remember } from './search/recent';
import { groupsOf } from './search/results';
import { usePlaces, useSchool, useWho } from './search/useSearch';
import { isIndian, latin, wordsOf } from './search/words';

const PAUSE = 200; // after the last letter
const TITLES = {
  students: 'nav.students',
  sections: 'search.classes',
  lessons: 'search.lessons',
  staff: 'nav.staff',
  places: 'search.pages',
  holidays: 'nav.holidays',
  activities: 'classes.tabs.activities',
  years: 'nav.years',
};
const NOTHING = { students: [], sections: [], subjects: [], topics: [], staff: [], holidays: [], activities: [], years: [] };

// Where the name of something opened before is found: only its number was kept.
const LOOK_UP = {
  students: [(id) => `/students/${id}`, ({ data: s }) => ({ ...s, sectionName: s.enrollment?.sectionName })],
  staff: [(id) => `/users/${id}`, ({ data }) => data],
  sections: [() => '/sections', ({ data }, id) => data.map((s) => ({ ...s, teacherName: s.classTeacher?.name })).find((s) => s.id === id)],
  subjects: [
    () => '/syllabus/progress',
    ({ data }, id) => data.map((s) => ({ id: s.subjectId, name: s.subjectName, sectionId: s.sectionId, sectionName: s.sectionName })).find((s) => s.id === id),
  ],
};
function useOpenedBefore(places) {
  const { schoolId, yearId } = useSession();
  const [known] = useState(() =>
    recent()
      .map((key) => [key, ...key.split(':')])
      .filter(([, kind]) => kind === 'places' || LOOK_UP[kind])
      .map(([key, kind, id, tab]) => ({ key, kind, id: kind === 'places' ? id : Number(id), tab, url: LOOK_UP[kind]?.[0](id) })),
  );
  // The same questions as those of the pages, so that what was open a moment ago needs no request.
  const urls = [...new Set(known.map((x) => x.url).filter(Boolean))];
  const answers = useQueries({
    queries: urls.map((url) => ({
      queryKey: [url, null, schoolId ?? null, yearId ?? null],
      queryFn: () => api.get(url),
      retry: false,
      staleTime: 300000,
    })),
  });
  return known.flatMap(({ key, kind, id, tab, url }) => {
    if (kind === 'places') return places.filter((p) => p.id === id).map((p) => ({ ...p, kind, key }));
    const answer = answers[urls.indexOf(url)].data;
    const x = answer && LOOK_UP[kind][1](answer, id);
    return x ? [{ ...x, kind, key, tab: TABS_OF[kind].find((y) => y.id === tab) }] : [];
  });
}

const Group = ({ title, children }) => (
  <Section title={title} sx={{ '& h2': { fontSize: '1.1rem', color: 'text.secondary', px: 0.5 } }}>
    <Rows>{children}</Rows>
  </Section>
);

// Before anything is typed: what was opened last, and what one needs most.
function Start({ who, places, onOpen }) {
  const { t } = useTranslation();
  const before = useOpenedBefore(places);
  const often = oftenNeeded(places, who.role).filter((p) => !before.some((x) => x.kind === 'places' && x.id === p.id));
  return (
    <>
      {before.length > 0 && (
        <Group title={t('search.recent')}>
          {before.map((x) => (
            <Result key={x.key} x={x} who={who} onOpen={onOpen} />
          ))}
        </Group>
      )}
      <Group title={t('search.often')}>
        {often.map((p) => (
          <Result key={p.id} x={{ ...p, kind: 'places' }} who={who} onOpen={onOpen} />
        ))}
      </Group>
    </>
  );
}

// Finds everything there is: children, classes, lessons, people, holidays, and every page, tab and setting of the app. Enter
// opens the first one found; the arrow keys go through the others.
export default function SearchDialog({ onClose }) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const listId = useId();
  const who = useWho();
  const { places, find } = usePlaces(who);
  const [text, setText] = useState('');
  const typed = text.trim();
  const [asked, setAsked] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setAsked(typed), PAUSE);
    return () => clearTimeout(id);
  }, [typed]);

  const found = useMemo(() => find(typed), [find, typed]);
  const sure = find(asked)[0]?.rank <= 1;
  const school = useSchool(asked, { sure });
  const long = [...typed].length > 1;
  const failed = long && school.isError;
  const waiting = long && !failed && (asked !== typed || school.isFetching);
  const answer = (long && school.data) || { found: NOTHING };
  const groups = useMemo(() => groupsOf(answer.found, found), [answer.found, found]);
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  // Also the letters of Rahul for राहुल.
  const words = useMemo(() => [...wordsOf(typed), ...(isIndian(typed) ? wordsOf(latin(typed)) : [])], [typed]);

  // Whoever types and presses Enter at once means what is about to be found, not what stands there from before.
  const list = useRef(null);
  const input = useRef(null);
  const [go, setGo] = useState(false);
  const rows = () => [...list.current.querySelectorAll('a.row')];
  useEffect(() => {
    if (go && !waiting) list.current.querySelector('a.row')?.click();
  }, [go, waiting]);

  const open = (what) => {
    remember(what);
    onClose();
  };
  const keys = (e) => {
    if (e.nativeEvent.isComposing) return; // the keyboard is still putting an Indian letter together
    const at = document.activeElement;
    if (e.key === 'Enter' && at === input.current) {
      e.preventDefault();
      if (!typed) return;
      const certain = groups[0]?.items[0].rank === 0 && groups[0].kind === 'places';
      if (waiting && !certain) {
        setAsked(typed);
        setGo(true);
      } else rows()[0]?.click();
      return;
    }
    const all = rows();
    const row = at.closest?.('[role=group]')?.previousElementSibling ?? at;
    const i = all.indexOf(row);
    const pills = row.nextElementSibling?.matches('[role=group]') ? [...row.nextElementSibling.querySelectorAll('a')] : [];
    const to = {
      ArrowDown: () => all[i + 1] ?? all.at(-1),
      ArrowUp: () => all[i - 1] ?? input.current,
      ...(at !== input.current && {
        ArrowRight: () => pills[pills.indexOf(at) + 1] ?? at,
        ArrowLeft: () => (at === row ? at : (pills[pills.indexOf(at) - 1] ?? row)),
      }),
    }[e.key];
    if (to) {
      e.preventDefault();
      const next = to();
      next?.focus();
      if (next && next === all[0]) list.current.scrollTop = 0; // with its heading
    } else if (at !== input.current && (e.key === 'Backspace' || (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey))) {
      input.current.focus(); // typed on: the letter goes into the field
    }
  };

  return (
    <AppDialog
      onClose={onClose}
      fullScreen={!desktop}
      maxWidth={false}
      onKeyDown={keys}
      aria-label={t('common.search')}
      slotProps={{
        // Nothing is lost by a tap beside it.
        container: { onClick: (e) => e.target === e.currentTarget && onClose() },
        paper: { sx: { bgcolor: 'background.default', ...(desktop && { width: 780, height: 'min(780px, 86vh)' }) } },
      }}
    >
      <Stack direction="row" sx={{ gap: 1, alignItems: 'center', p: { xs: '8px 12px 8px 4px', md: '18px 18px 12px 22px' } }}>
        {!desktop && (
          <IconButton aria-label={t('common.close')} onClick={onClose}>
            <I.back />
          </IconButton>
        )}
        <TextField
          type="search"
          autoFocus
          inputRef={input}
          placeholder={t('search.hint')}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setGo(false);
            list.current.scrollTop = 0;
          }}
          sx={(th) => ({ '--field': th.md.surface, '& input': { pl: 0.5 }, '& input::-webkit-search-cancel-button': { display: 'none' } })}
          slotProps={{
            htmlInput: {
              'aria-label': t('common.search'),
              'aria-controls': listId,
              autoComplete: 'off',
              autoCorrect: 'off',
              spellCheck: false,
              enterKeyHint: 'search',
              maxLength: 100,
            },
            input: {
              startAdornment: (
                <InputAdornment position="start" sx={{ width: 24, justifyContent: 'center' }}>
                  {waiting ? <CircularProgress size={20} aria-hidden /> : <I.search />}
                </InputAdornment>
              ),
              endAdornment: text && (
                <InputAdornment position="end" sx={{ mr: -1 }}>
                  <IconButton
                    aria-label={t('search.clear')}
                    onClick={() => {
                      setText('');
                      input.current.focus();
                    }}
                  >
                    <I.close />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        {desktop && <Button onClick={onClose}>{t('common.close')}</Button>}
      </Stack>
      <Box ref={list} id={listId} sx={{ flex: 1, overflowY: 'auto', overscrollBehavior: 'contain', px: { xs: 1.5, md: 2.75 }, pt: 0.5, pb: 3 }}>
        <span role="status" className="spoken">
          {typed && !waiting && (count ? t('search.found', { count }) : t('search.nothing', { text: typed }))}
        </span>
        <Stack sx={{ gap: 2.25 }}>
          {failed && (
            <Alert severity="warning" icon={school.error.code === 'NETWORK' ? <I.offline fontSize="inherit" /> : undefined}>
              {school.error.code === 'NETWORK' ? t('search.offline') : t(`errors.${school.error.code}`, { defaultValue: t('errors.INTERNAL') })}
            </Alert>
          )}
          {!typed ? (
            <Start who={who} places={places} onOpen={open} />
          ) : (
            <>
              {answer.guessed && <Typography sx={{ px: 0.5, fontWeight: 600 }}>{t('search.guessed', { text: typed })}</Typography>}
              {groups.map((g) => (
                <Group key={g.kind} title={t(TITLES[g.kind])}>
                  {g.items.map((x, i) => (
                    <Result
                      key={`${x.kind}-${x.chapter ? 'c' : ''}${x.id ?? x.name}`}
                      x={x}
                      words={words}
                      who={who}
                      onOpen={open}
                      pills={!i && ['students', 'sections', 'staff'].includes(g.kind)}
                    />
                  ))}
                </Group>
              ))}
              {!count && !waiting && (
                <Box sx={{ py: 4, px: 2, textAlign: 'center' }}>
                  <Typography variant="h3" component="p" sx={{ mb: 1, overflowWrap: 'anywhere' }}>
                    {t('search.nothing', { text: typed })}
                  </Typography>
                  <Typography sx={{ color: 'text.secondary', maxWidth: 440, mx: 'auto' }}>{t('search.nothingText')}</Typography>
                </Box>
              )}
            </>
          )}
        </Stack>
      </Box>
    </AppDialog>
  );
}
