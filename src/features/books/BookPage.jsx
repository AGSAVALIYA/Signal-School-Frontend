import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Box, Button, IconButton, Slider, Tooltip } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { ErrorState, Loading, useBack, useTitle } from '../../shared/components/ui';
import useHint from '../../shared/hooks/useHint';
import { I } from '../../theme/icons';
import Contents from './Contents';
import FlipBook from './FlipBook';
import KeepButton from './KeepButton';

import { clampPage, pair } from './flip';
import { loadPage } from './store';
import { lastPage, rememberPage, useBook } from './useBooks';

const ROMAN = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];

const Desk = styled('div')(({ theme: th }) => ({
  position: 'fixed',
  inset: 0,
  zIndex: 1250, // above the bars of the app, below dialogs and messages
  display: 'flex',
  flexDirection: 'column',
  color: '#fff',
  backgroundColor: '#1f242e',
  backgroundImage: 'radial-gradient(ellipse at 50% 40%, #3a4252, #1f242e 75%)',
  // Books are read here, not copied.
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
  '@media print': { display: 'none' },
  '& .table': { position: 'relative', flex: 1, minHeight: 0 },
  '& .bar': { display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', minHeight: 56, boxSizing: 'border-box', backgroundColor: '#1f242e' },
  '& .bar:first-of-type': { paddingTop: 'max(4px, env(safe-area-inset-top, 0px))' },
  '& .bar.low': { paddingBottom: 'max(6px, env(safe-area-inset-bottom, 0px))', flexWrap: 'wrap', justifyContent: 'center', columnGap: 12 },
  '& h1': {
    ...th.typography.body1,
    fontWeight: 700,
    flex: 1,
    minWidth: 0,
    margin: '0 4px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  '& .MuiIconButton-root': { color: '#fff', '&:hover': { backgroundColor: 'rgba(255,255,255,.14)' }, '&.Mui-disabled': { color: 'rgba(255,255,255,.35)' } },
  '& :focus-visible': { outline: '3px solid #fff', outlineOffset: -2 },
  '& .number': { display: 'inline-flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' },
  '& .number input': {
    font: 'inherit',
    fontSize: 16, // smaller letters make iPhones zoom in
    fontWeight: 700,
    width: '4.2em',
    minHeight: 44,
    boxSizing: 'border-box',
    textAlign: 'center',
    color: '#1b1b1f',
    backgroundColor: '#fff',
    border: 0,
    borderRadius: 22,
  },
}));

// The size of a page that fits on the table, one or two beside each other.
function useFit(ratio) {
  const [box, setBox] = useState(null);
  const ref = useCallback((el) => {
    if (!el) return undefined;
    const look = new ResizeObserver(([e]) => setBox({ width: e.contentRect.width, height: e.contentRect.height }));
    look.observe(el);
    return () => look.disconnect();
  }, []);
  if (!box?.width) return [ref, null];
  const [width, height] = [box.width - 20, box.height - 20];
  const two = width >= 700 && width > height * 1.05;
  const w = Math.floor(Math.min(two ? width / 2 : width, height / ratio));
  return [ref, { two, w, h: Math.round(w * ratio) }];
}

// The number of the page, to type another one.
function PageNumber({ count, label, onGo }) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState(null);
  const go = (e) => {
    e.preventDefault();
    if (typed) onGo(clampPage(Number(typed), count));
    setTyped(null);
    e.currentTarget.querySelector('input').blur();
  };
  return (
    <form className="number" onSubmit={go}>
      <label htmlFor="book-page">{t('books.pageWord')}</label>
      <input
        id="book-page"
        inputMode="numeric"
        autoComplete="off"
        enterKeyHint="go"
        value={typed ?? label}
        onFocus={(e) => (setTyped(''), e.target.select())}
        onChange={(e) =>
          setTyped(
            e.target.value
              .replace(/[०-९]/g, (d) => '०१२३४५६७८९'.indexOf(d))
              .replace(/[૦-૯]/g, (d) => '૦૧૨૩૪૫૬૭૮૯'.indexOf(d))
              .replace(/\D/g, '')
              .slice(0, 4),
          )
        }
        onBlur={(e) => typed && go({ preventDefault() {}, currentTarget: e.target.form })}
        placeholder={label}
      />
      <span>{t('books.ofPages', { count })}</span>
    </form>
  );
}

// Gets the pages around the open one, the next ones first, so that they are there when somebody turns. Little on mobile data that is
// to be saved.
function useAhead(book, n, two, size) {
  useEffect(() => {
    let gone = false;
    const saving = navigator.connection?.saveData;
    const steps = saving ? [1] : two ? [2, 3, -1, -2, 4, 5] : [1, 2, -1, 3];
    const from = two ? pair(n)[0] : n;
    (async () => {
      for (const d of [0, ...(two ? [1] : []), ...steps]) {
        if (gone) return;
        const p = from + d;
        if (p >= 1 && p <= book.pageCount) await loadPage(book.id, p, size).catch(() => {});
      }
    })();
    return () => {
      gone = true;
    };
  }, [book.id, book.pageCount, n, two, size]);
}

function Tool({ name, icon, ...rest }) {
  const Icon = I[icon];
  return (
    <Tooltip title={name} slotProps={{ popper: { sx: { zIndex: 1300 } } }}>
      <span>
        <IconButton aria-label={name} {...rest}>
          <Icon />
        </IconButton>
      </span>
    </Tooltip>
  );
}

function Reader({ book }) {
  const { t } = useTranslation();
  useTitle(book.title);
  const back = useBack(undefined, '/books');
  const [params, setParams] = useSearchParams();
  const [n, setN] = useState(() => clampPage(Number(params.get('page')) || lastPage(book.id), book.pageCount));
  const [sliding, setSliding] = useState(null);
  const [all, setAll] = useState(false);
  const [bars, setBars] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [hint, closeHint] = useHint('book', 2);
  const [table, fit] = useFit(book.ratio);
  const flip = useRef(null);
  const size = (fit?.w ?? 0) * Math.min(window.devicePixelRatio || 1, 3) > 1350 ? 'l' : 'm';
  useAhead(book, n, Boolean(fit?.two), size);
  const show = useCallback(
    (to) => {
      setN(to);
      rememberPage(book.id, to);
      setParams({ page: to }, { replace: true });
      closeHint();
    },
    [book.id, setParams, closeHint],
  );
  useEffect(() => {
    const keys = (e) => {
      if (e.target.closest('input, [role=dialog]') || e.altKey || e.ctrlKey || e.metaKey) return;
      const act = {
        ArrowRight: () => flip.current?.turn(1),
        PageDown: () => flip.current?.turn(1),
        ArrowLeft: () => flip.current?.turn(-1),
        PageUp: () => flip.current?.turn(-1),
        Home: () => flip.current?.go(1),
        End: () => flip.current?.go(book.pageCount),
        '+': () => flip.current?.zoomTo(2),
        '-': () => flip.current?.zoomTo(1),
      }[e.key];
      if (!act) return;
      e.preventDefault();
      act();
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [book.pageCount]);
  // The numbers printed in the book: its cover and foreword often come before page 1.
  const front = book.frontPages ?? 0;
  const labelOf = (p) => (p > front ? String(p - front) : ROMAN[p] || String(p));
  const open = fit?.two ? pair(n).filter((p) => p >= 1 && p <= book.pageCount) : [n];
  const [first, last] = [open[0] <= 1, open.at(-1) >= book.pageCount];
  const label = open.map(labelOf).join('–');
  const full = document.fullscreenEnabled && (() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()));
  return (
    <Desk role="region" aria-label={book.title} onContextMenu={(e) => e.target.tagName !== 'INPUT' && e.preventDefault()}>
      {/* The bars go away with a tap in the middle; with the keyboard they stay within reach. */}
      <Box className="bar" sx={!bars && { '&:not(:focus-within)': { visibility: 'hidden' } }}>
        <Tool name={t('common.back')} icon="back" onClick={back} />
        <h1>{book.title}</h1>
        <KeepButton book={book} small />
        <Tool name={t('books.contents')} icon="list" onClick={() => setAll(true)} />
        <Tool name={t(zoom > 1 ? 'books.smaller' : 'books.larger')} icon="zoom" onClick={() => flip.current.zoomTo(zoom > 1 ? 1 : 2)} aria-pressed={zoom > 1} />
        {full && (
          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            <Tool name={t('books.fullscreen')} icon="fullscreen" onClick={full} />
          </Box>
        )}
      </Box>
      <div className="table" ref={table}>
        {fit && <FlipBook ref={flip} book={book} n={n} {...fit} size={size} onPage={show} onMiddle={() => setBars((x) => !x)} onZoom={setZoom} />}
        {hint && (
          <Box
            sx={{
              position: 'absolute',
              insetInline: 0,
              bottom: 16,
              zIndex: 2,
              display: 'grid',
              placeItems: 'center',
              pointerEvents: 'none',
              px: 2,
              '& > p': { m: 0, py: 1, px: 2.5, borderRadius: 6, bgcolor: 'rgba(20,23,30,.88)', textAlign: 'center', maxWidth: 420 },
            }}
          >
            <p>{t('books.hint')}</p>
          </Box>
        )}
      </div>
      <Box className="bar low" sx={!bars && { '&:not(:focus-within)': { visibility: 'hidden' } }}>
        <Slider
          aria-label={t('books.pageWord')}
          min={1}
          max={book.pageCount}
          value={sliding ?? n}
          valueLabelDisplay="auto"
          onChange={(_, v) => setSliding(v)}
          onChangeCommitted={(_, v) => {
            setSliding(null);
            flip.current?.go(v);
          }}
          sx={{ flex: { xs: '0 0 calc(100% - 28px)', md: '1 1 200px' }, maxWidth: { md: 520 }, color: '#fff', height: 6 }}
        />
        <Tool name={t('books.previous')} icon="chevron" onClick={() => flip.current.turn(-1)} disabled={first} sx={{ transform: 'scaleX(-1)' }} />
        <PageNumber count={book.pageCount - front} label={label} onGo={(to) => flip.current.go(to + front)} />
        <Tool name={t('books.next')} icon="chevron" onClick={() => flip.current.turn(1)} disabled={last} />
      </Box>
      <Box aria-live="polite" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
        {t('books.page', { n: label })}
      </Box>
      {all && (
        <Contents
          book={book}
          n={n}
          labelOf={labelOf}
          onClose={() => setAll(false)}
          onPick={(to) => {
            setAll(false);
            flip.current.go(to);
          }}
        />
      )}
    </Desk>
  );
}

// A book, to read like one of paper.
export default function BookPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const back = useBack(undefined, '/books');
  const q = useBook(Number(id));
  const { book } = q;
  if (book?.ready) return <Reader key={book.id} book={book} />;
  if (q.isPending) return <Loading />;
  return (
    <Box>
      <ErrorState error={q.error ?? { code: 'NOT_FOUND' }} onRetry={q.refetch} />
      <Button onClick={back}>{t('common.back')}</Button>
    </Box>
  );
}
