import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { todayISO } from '../../shared/utils/format';
import { FORMS, GRADES, WHO, linesOf, noteOf } from './forms';
import { coverOf, monthRows } from './paper';

// The school's own card on paper: its pages are pictures, and what belongs to the child is written over them. All places are
// measured on the design, in hundredths of the width (x, w) and the height (y, h) of a page.
const PICTURES = import.meta.glob('./pages/*.webp', { eager: true, query: '?url', import: 'default' });
const picture = (form, page) => PICTURES[`./pages/card-${form}-${page}.webp`];
const PAGES = [1, 2, 3, 4, 5, 6];

const INK = '#1a2b6d'; // like a pen: what is written stands out from what is printed
const Paper = styled('div')({
  position: 'relative',
  containerType: 'inline-size',
  width: '100%',
  maxWidth: 800,
  aspectRatio: '210 / 297',
  marginInline: 'auto',
  overflow: 'hidden',
  backgroundColor: '#fff',
  color: INK,
  '& > img.page': { position: 'absolute', inset: 0, width: '100%', height: '100%' },
  '& > .at': { position: 'absolute', display: 'flex', alignItems: 'center', fontSize: '1.75cqw', lineHeight: 1.25, fontWeight: 600 },
  '& > .mid': { justifyContent: 'center', textAlign: 'center' },
  // What a teacher writes is made smaller until it fits into its box (useFit): --fit is 1 or less.
  // Nothing is cut off here: the signs above Marathi letters (ी, े) stand out of their line.
  '& > .fit': { '& > span': { display: 'block', width: '100%', overflowWrap: 'anywhere' } },
  '& > .words': { fontSize: 'calc(1.55cqw * var(--fit, 1))', lineHeight: 1.2, paddingTop: '0.3cqw' },
  '& > .noted': { fontSize: '1.3cqw', gap: '0.7cqw', padding: '0 0.7cqw' },
  '& > .noted > b': { fontSize: '2.5cqw', lineHeight: 1, fontWeight: 600, flex: 'none' },
  '& > .noted > .fit': { flex: 1, minWidth: 0, fontSize: 'calc(1.3cqw * var(--fit, 1))', lineHeight: 1.36 },
  '& > .noted > .fit > span': { display: 'block', overflowWrap: 'anywhere' },
  '& > .grade': { fontSize: '2.5cqw', lineHeight: 1 },
  '& > .cover': { fontSize: '2.3cqw', alignItems: 'flex-end', whiteSpace: 'nowrap', lineHeight: 1.15 },
  // Two lines on the card: the first begins behind the word नाव.
  '& > .name': {
    display: 'block',
    fontSize: 'calc(2.5cqw * var(--fit, 1))',
    lineHeight: '5.3cqw',
    textIndent: '7.8cqw',
    overflow: 'hidden',
    overflowWrap: 'anywhere',
  },
  '& > .photo': { position: 'absolute', objectFit: 'cover' },
  '& svg': { width: '2.6cqw', height: '2.6cqw' },
  '@media print': { page: 'card', width: '210mm', maxWidth: 'none', height: '296.9mm', aspectRatio: 'auto', breakInside: 'avoid' },
});

const At = ({ x, y, w, h, className = '', fit, children }) =>
  children ? (
    <div className={`at ${className}${fit ? ' fit' : ''}`} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}>
      {fit ? <span>{children}</span> : children}
    </div>
  ) : null;

// A grade, alone in the middle of its box or with a few words beside it.
const Grade = ({ answers, place, className = 'mid', ...box }) => {
  const [letter, note] = [GRADES[answers[place]], answers[noteOf(place)]];
  if (!note)
    return (
      <At className={`${className} grade`} {...box}>
        {letter}
      </At>
    );
  return (
    <At className="noted" {...box}>
      {letter && <b>{letter}</b>}
      <div className="fit">
        <span>{note}</span>
      </div>
    </At>
  );
};

const STEP = 0.06;
const LEAST = 0.25;
// Makes text smaller, step by step, until none of it is cut off. All boxes together: measured first and changed afterwards, so that a
// class with thousands of comments needs a few layouts and not one for each. Sizes are parts of the paper's width, so what fits on
// the screen fits on paper as well.
function useFit(ref, key) {
  useLayoutEffect(() => {
    const fit = () => {
      let open = [...(ref.current?.querySelectorAll('.fit') ?? [])].map((box) => ({ box, text: box.firstElementChild, size: 1 }));
      open.forEach(({ box }) => box.style.removeProperty('--fit'));
      while (open.length) {
        const over = open.map(({ box, text }) => {
          const room = (box.classList.contains('at') ? box : box.parentElement).getBoundingClientRect().height;
          return text.getBoundingClientRect().height - room * (box.classList.contains('name') ? 1 : 0.95); // a little air at the lines
        });
        open = open.filter((x, i) => over[i] > 0.01 && x.size > LEAST);
        open.forEach((x) => {
          x.size -= STEP;
          x.box.style.setProperty('--fit', x.size.toFixed(2));
        });
      }
    };
    fit();
    // The letters of the app may come later than the page.
    let here = true;
    document.fonts?.ready.then(() => here && fit());
    return () => void (here = false);
  }, [ref, key]);
}
const Tick = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Neighbouring columns from the lines between them.
const columns = (...edges) => edges.slice(1).map((end, i) => ({ x: edges[i], w: end - edges[i] }));
const TERM_COLUMNS = columns(3.7, 24.5, 45.8, 70, 96.4);
const MONTH_COLUMNS = columns(15, 21.8, 28.6, 35.4, 42.2, 48.95, 55.7, 62.5, 69.3, 76.05, 82.9, 89.7, 96.5);
const MONTH_ROWS = [56.1, 59.5, 62.9, 66.25];
const MEET = columns(3.4, 34.3, 65.3);
const CARE = columns(3.6, 24.35, 56.2, 79.7, 96.6);
const HOME = columns(3.6, 27.15, 50.95, 76.05, 96.6);
const NATURE = columns(34.3, 50.05, 65.05, 80.35, 96.3);
const BOX = 2.87;

function Cover({ data, today }) {
  const cover = coverOf({ student: data.student, section: data.section, year: data.year, today });
  return (
    <>
      {data.photoUrl && <img className="photo" src={data.photoUrl} alt="" style={{ left: '7.58%', top: '32.63%', width: '23.08%', height: '16.32%' }} />}
      <At className="name" fit x={35.9} y={31.45} w={55.2} h={7.5}>
        {cover.name}
      </At>
      <At className="cover mid" x={42.7} y={37.8} w={14.8} h={3.6}>
        {cover.class}
      </At>
      <At className="cover mid" x={73.6} y={37.8} w={17.4} h={3.6}>
        {cover.year}
      </At>
      <At className="cover" x={42} y={41.5} w={49} h={3.6}>
        {cover.age}
      </At>
      <At className="cover" x={50} y={45.1} w={41} h={3.6}>
        {cover.born}
      </At>
      {monthRows(data.months).map((row, r) =>
        row.map((text, c) => (
          <At key={`${r}.${c + 1}`} className="mid" {...MONTH_COLUMNS[c]} y={MONTH_ROWS[r]} h={3.4}>
            {text}
          </At>
        )),
      )}
    </>
  );
}

const Behaviour = ({ answers: a }) => (
  <>
    {[1, 2, 3].map((n) => [
      <At key={`topic${n}`} className="mid words" fit x={MEET[0].x + 0.5} w={MEET[0].w - 1} y={11.55 + (n - 1) * 2.89} h={2.85}>
        {a[`meet.${n}.topic`]}
      </At>,
      <At key={`who${n}`} className="mid" {...MEET[1]} y={11.55 + (n - 1) * 2.89} h={2.85}>
        {WHO[a[`meet.${n}.who`]]}
      </At>,
    ])}
    {[
      ['care', CARE, 27.85],
      ['home', HOME, 41.3],
    ].map(([what, cols, top]) =>
      cols.map((col, c) =>
        [1, 2].map((half) => (
          <Grade key={`${what}${c + 1}.${half}`} answers={a} place={`${what}.${c + 1}.${half}`} {...col} y={top + (half - 1) * 2.95} h={BOX} />
        )),
      ),
    )}
  </>
);

const LastPage = ({ form, answers: a }) => (
  <>
    {form.nature?.map((name, n) =>
      NATURE.map((col, i) => (
        <At key={`${name}${i + 1}`} className="mid" {...col} y={form.natureTop + n * 2.315} h={2.3}>
          {a[`nature.${n + 1}.${i + 1}`] && <Tick />}
        </At>
      )),
    )}
    {[1, 2].map((half) => [
      <At key={`about${half}`} className="words" fit x={13.4} w={82.4} y={form.about[half - 1]} h={2.95}>
        {a[`about.${half}`]}
      </At>,
      <Grade key={`remark${half}`} answers={a} place={`remark.${half}`} className="" x={11.5} w={60} y={form.remark[half - 1]} h={2.4} />,
    ])}
    <At className="words" fit x={4.3} w={91.4} y={form.skills} h={BOX}>
      {a.skills}
    </At>
  </>
);

// One child's card. `data`: what GET /report-cards/:id says about a class that has such a card.
export default function CardPaper({ data }) {
  const { t } = useTranslation();
  const form = FORMS[data.form];
  const { answers } = data;
  const today = todayISO();
  const lines = linesOf(form);
  const paper = useRef(null);
  useFit(paper, `${data.student.name}${JSON.stringify(answers)}`);
  return (
    <article ref={paper} aria-label={t('marks.reportCardOf', { name: data.student.name })} style={{ display: 'grid', gap: 12 }} className="card-paper">
      {PAGES.map((page) => {
        const tops = form.rows[page] ?? [];
        const before = PAGES.filter((x) => x < page).reduce((sum, x) => sum + (form.rows[x]?.length ?? 0), 0);
        const here = lines.slice(before, before + tops.length);
        return (
          <Paper key={page} lang="mr">
            <img className="page" src={picture(data.form, page)} alt="" />
            {page === 1 && <Cover data={data} today={today} />}
            {page === 2 && <Behaviour answers={answers} />}
            {here.map(({ id }, i) =>
              TERM_COLUMNS.map((col, term) => <Grade key={`${id}.${term + 1}`} answers={answers} place={`${id}.${term + 1}`} {...col} y={tops[i]} h={BOX} />),
            )}
            {page === 6 && <LastPage form={form} answers={answers} />}
          </Paper>
        );
      })}
    </article>
  );
}

// Printing before the pictures have come would give empty pages. `photos`: links of the children's photos.
export function usePicturesReady(form, photos = []) {
  // `form` null: only the photos.
  const [ready, setReady] = useState(null);
  const all = [...(form ? PAGES.map((page) => picture(form, page)) : []), ...photos.filter(Boolean)];
  const key = all.map((x) => x.split('?')[0]).join();
  useEffect(() => {
    let here = true;
    const load = (src) =>
      new Promise((done) => {
        const img = new Image();
        img.onload = img.onerror = done;
        img.src = src;
      });
    Promise.all(all.map(load)).then(() => here && setReady(key));
    return () => void (here = false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the list, which is new at every render
  }, [key]);
  return ready === key;
}
