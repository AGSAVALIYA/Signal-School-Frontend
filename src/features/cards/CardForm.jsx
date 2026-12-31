import { memo, useCallback, useEffect, useState } from 'react';
import { Box, Button, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import SaveButton from '../../shared/components/SaveButton';
import Segments from '../../shared/components/Segments';
import { Block, Blocks, BottomBar, Section } from '../../shared/components/pieces';
import useDraft from '../../shared/hooks/useDraft';
import useJustNow from '../../shared/hooks/useJustNow';
import { discardUnsaved, useUnsaved } from '../../shared/hooks/useUnsaved';
import { kept } from '../../shared/utils/kept';
import { I } from '../../theme/icons';
import FinalTab from './FinalTab';
import { FINAL } from './final';
import {
  CARE,
  GRADES,
  GRADE_NAMES,
  FINAL_NAME,
  HOME,
  NOTE,
  REMARK_NOTE,
  TERMS,
  TERM_NAMES,
  TITLES,
  WHO,
  changes,
  fillIn,
  halfOf,
  noteOf,
  progress,
  progressOfYear,
} from './forms';

// The four terms, and all of them together.
export const TERM_ITEMS = [...TERMS.map((x) => ({ value: x, label: TERM_NAMES[x - 1], lang: 'mr' })), { value: FINAL, label: FINAL_NAME, lang: 'mr' }];

// Three big buttons: अ, ब, क. Another tap on the chosen one empties the line.
const Choice = styled('div')(({ theme: th }) => ({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(56px, 1fr))',
  gap: 3,
  '& button': {
    minHeight: 48,
    border: 0,
    borderRadius: 10,
    font: 'inherit',
    fontSize: '1.2rem',
    fontWeight: 700,
    color: th.md.onSurface,
    backgroundColor: th.md.surfaceHigh,
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    ...(th.md.strong && { boxShadow: `inset 0 0 0 1px ${th.md.outline}` }),
    '&:first-of-type': { borderTopLeftRadius: 24, borderBottomLeftRadius: 24 },
    '&:last-of-type': { borderTopRightRadius: 24, borderBottomRightRadius: 24 },
    '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: 2 },
    '&[aria-pressed=true]': { color: th.md.onPrimary, backgroundColor: th.md.primary },
    '&:disabled': { cursor: 'default' },
  },
}));

// Memoised: a tap draws one line anew, not all sixty.
const Line = memo(function Line({ place, text, value, note, max = NOTE, readOnly, onSet }) {
  const { t } = useTranslation();
  const [writing, setWriting] = useState(false);
  const open = writing || Boolean(note);
  return (
    <Block
      role="group"
      aria-label={text}
      lang="mr"
      sx={{ display: 'grid', gap: 1, alignItems: 'center', gridTemplateColumns: { xs: 'minmax(0, 1fr) auto', sm: 'minmax(0, 1fr) 260px auto' }, py: 1.25 }}
    >
      <Typography sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>{text}</Typography>
      <Choice>
        {Object.entries(GRADES).map(([grade, letter]) => (
          <button
            key={grade}
            type="button"
            aria-label={`${letter}, ${GRADE_NAMES[grade]}`}
            aria-pressed={value === grade}
            disabled={readOnly}
            onClick={() => onSet(place, value === grade ? null : grade)}
          >
            {letter}
          </button>
        ))}
      </Choice>
      <IconButton
        aria-label={t('cards.comment')}
        aria-expanded={open}
        disabled={readOnly || Boolean(note)}
        onClick={() => setWriting((w) => !w)}
        sx={{ color: open ? 'primary.main' : 'text.secondary' }}
      >
        <I.comment />
      </IconButton>
      {open && (
        <TextField
          label={t('cards.comment')}
          value={note ?? ''}
          disabled={readOnly}
          autoFocus={writing && !note}
          multiline
          onChange={(e) => {
            setWriting(true); // an emptied box stays until the next visit
            onSet(noteOf(place), e.target.value.replace(/\n/g, ' '));
          }}
          helperText={(note?.length ?? 0) > max * 0.7 ? `${note.length} / ${max}` : undefined}
          slotProps={{ htmlInput: { maxLength: max, lang: 'mr' } }}
          sx={{ gridColumn: '1 / -1' }}
        />
      )}
    </Block>
  );
});

const Words = ({ place, label, max, answers, readOnly, onSet }) => (
  <TextField
    label={label}
    value={answers[place] ?? ''}
    disabled={readOnly}
    multiline
    onChange={(e) => onSet(place, e.target.value.replace(/\n/g, ' '))}
    helperText={(answers[place]?.length ?? 0) > max * 0.8 ? `${answers[place].length} / ${max}` : undefined}
    slotProps={{ htmlInput: { maxLength: max, lang: 'mr' } }}
    fullWidth
  />
);
const Marathi = ({ letter, children }) => (
  <span lang="mr">
    {letter ? `${letter}. ` : ''}
    {children}
  </span>
);

// Everything a teacher fills in on one child's card, for the chosen term. `onSave(answers)` gets only what changed and says whether
// it worked; `onNext` opens the next child.
export default function CardForm({ form, child, term, onTerm, readOnly, onSave, onNext }) {
  const { t } = useTranslation();
  const [answers, setAnswers, { touched, commit }] = useDraft(child, (c) => c.answers);
  const [saving, setSaving] = useState(false);
  const [just, sayJust] = useJustNow();
  const name = `card.${child.enrollmentId}`;
  // Not lost when the phone drops the page while somebody taps.
  const [before] = useState(() => (readOnly ? null : kept.get(name)));
  useEffect(() => {
    if (before) setAnswers((a) => ({ ...a, ...before }));
  }, [before, setAnswers]);
  const open = touched ? changes(answers, child.answers) : {};
  const changed = Object.keys(open).length > 0;
  const text = changed ? JSON.stringify(open) : null;
  useEffect(() => kept.set(name, text && JSON.parse(text)), [name, text]);
  useUnsaved(
    changed,
    useCallback(() => kept.set(name, null), [name]),
  );
  const set = useCallback((place, value) => setAnswers((a) => ({ ...a, [place]: value })), [setAnswers]);
  const save = async (next) => {
    setSaving(true);
    const ok = !changed || (await onSave(open));
    setSaving(false);
    if (!ok) return;
    if (next) {
      discardUnsaved();
      next();
    } else {
      commit(answers);
      sayJust(t('common.saved'));
    }
  };
  const half = halfOf(term);
  const { done, total } = term === FINAL ? progressOfYear(form, answers) : progress(form, answers, term);
  const field = { answers, readOnly, onSet: set };
  const lines = (list, max) => (
    <Blocks>
      {list.map(([place, words]) => (
        <Line key={place} place={place} text={words} value={answers[place]} note={answers[noteOf(place)]} max={max} readOnly={readOnly} onSet={set} />
      ))}
    </Blocks>
  );
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 3 }}>
      <Segments aria-label={t('marks.term')} items={TERM_ITEMS} value={term} onChange={onTerm} />
      {term === FINAL ? (
        <FinalTab studentId={child.studentId} answers={answers} changed={changed} />
      ) : (
        <>
          {!readOnly && done < total && (
            <Block sx={{ display: 'grid', gap: 1.25 }}>
              <Typography sx={{ fontWeight: 600 }}>{t('cards.fillEmpty', { count: total - done })}</Typography>
              <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
                {Object.keys(GRADES).map((grade) => (
                  <Button key={grade} variant="tonal" onClick={() => setAnswers((a) => fillIn(form, a, term, grade))}>
                    <span lang="mr">{`${GRADES[grade]} – ${GRADE_NAMES[grade]}`}</span>
                  </Button>
                ))}
                {term > 1 && progress(form, answers, term - 1).done > 0 && (
                  <Button variant="tonal" onClick={() => setAnswers((a) => fillIn(form, a, term, null))}>
                    {t('cards.likeBefore')}
                  </Button>
                )}
              </Stack>
            </Block>
          )}
          {form.sections.map(([letter, title, list], s) => (
            <Section key={letter} title={<Marathi letter={letter}>{title}</Marathi>}>
              {lines(list.map((words, n) => [`${s + 1}.${n + 1}.${term}`, words]))}
            </Section>
          ))}
          {form.nature && (
            <Section title={<Marathi>{TITLES.nature}</Marathi>} note={t('cards.natureHint')}>
              <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }} lang="mr">
                {form.nature.map((trait, n) => {
                  const place = `nature.${n + 1}.${term}`;
                  const on = answers[place] === 'Y';
                  return (
                    <Button key={trait} variant={on ? 'contained' : 'tonal'} aria-pressed={on} disabled={readOnly} onClick={() => set(place, on ? null : 'Y')}>
                      {trait}
                    </Button>
                  );
                })}
              </Stack>
            </Section>
          )}
          {half && (
            <>
              <Section title={<Marathi>{TITLES.care}</Marathi>}>{lines(CARE.map((words, c) => [`care.${c + 1}.${half}`, words]))}</Section>
              <Section title={<Marathi>{TITLES.home}</Marathi>}>{lines(HOME.map((words, c) => [`home.${c + 1}.${half}`, words]))}</Section>
              <Section title={<Marathi>{TITLES.about}</Marathi>} form>
                <Stack sx={{ gap: 2 }}>
                  <Words place={`about.${half}`} label={<Marathi>{TERM_NAMES[term - 1]}</Marathi>} max={180} {...field} />
                  {lines([[`remark.${half}`, TITLES.remark]], REMARK_NOTE)}
                </Stack>
              </Section>
            </>
          )}
          <Section title={<Marathi>{TITLES.meet}</Marathi>} note={t('cards.wholeYear')} form>
            <Stack sx={{ gap: 2 }}>
              {[1, 2, 3].map((n) => (
                <Box key={n} sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) 240px' } }}>
                  <Words place={`meet.${n}.topic`} label={<Marathi letter={n}>{TITLES.topic}</Marathi>} max={80} {...field} />
                  <TextField
                    select
                    label={<Marathi letter={n}>{TITLES.who}</Marathi>}
                    value={answers[`meet.${n}.who`] ?? ''}
                    disabled={readOnly}
                    onChange={(e) => set(`meet.${n}.who`, e.target.value || null)}
                  >
                    <MenuItem value="">–</MenuItem>
                    {Object.entries(WHO).map(([who, word]) => (
                      <MenuItem key={who} value={who} lang="mr">
                        {word}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>
              ))}
              <Words place="skills" label={<Marathi>{TITLES.skills}</Marathi>} max={180} {...field} />
            </Stack>
          </Section>
        </>
      )}
      {!readOnly && (
        <BottomBar>
          <SaveButton saving={saving} saved={!changed && just} disabled={saving} onClick={() => save(onNext)} sx={{ width: { sm: 280 } }}>
            {t(onNext ? 'cards.saveNext' : 'common.save')}
          </SaveButton>
          {onNext && changed && !saving && (
            <Button variant="tonal" onClick={() => save()} sx={{ minHeight: 56, flex: 'none' }}>
              {t('common.save')}
            </Button>
          )}
          <Typography sx={{ color: 'text.secondary', whiteSpace: 'nowrap', ml: 'auto' }}>{t('common.of', { done, total })}</Typography>
        </BottomBar>
      )}
    </Box>
  );
}
