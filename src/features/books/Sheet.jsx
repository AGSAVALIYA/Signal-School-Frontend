import { useLayoutEffect, useRef, useState } from 'react';
import { Box, Button, CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { loadPage, readyPage } from './store';

const SIZES = ['s', 'm', 'l'];

// One page of a book, painted: there is no picture to hold, drag or save. The parent gives the size and white paper. While the page
// loads, the smaller picture of it is shown when it is there.
export default function Sheet({ book, n, size, decorative }) {
  const { t } = useTranslation();
  const canvas = useRef(null);
  const [failed, setFailed] = useState(null); // { code, of }
  const [tries, setTries] = useState(0);
  const of = `${book.id}/${n}/${size}/${tries}`;
  useLayoutEffect(() => {
    let best = -1;
    let gone = false;
    const paint = (picture, rank) => {
      const c = canvas.current;
      if (gone || !c || rank <= best) return;
      best = rank;
      c.width = picture.width;
      c.height = picture.height;
      c.getContext('2d').drawImage(picture, 0, 0);
      c.dataset.painted = '';
    };
    const wanted = SIZES.indexOf(size);
    for (const [rank, s] of SIZES.entries()) {
      const there = rank <= wanted && readyPage(book.id, n, s);
      if (there) paint(there, rank);
    }
    if (best < 0 && wanted) loadPage(book.id, n, 's').then((x) => paint(x, 0), () => {}); // prettier-ignore
    loadPage(book.id, n, size).then(
      (x) => paint(x, wanted),
      (err) => !gone && best < 0 && setFailed({ code: err.code || 'NETWORK', of }),
    );
    return () => {
      gone = true;
    };
  }, [book.id, n, size, of]);
  const wrong = failed?.of === of ? failed.code : null;
  return (
    <>
      <canvas ref={canvas} {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': t('books.page', { n }) })} />
      {!decorative && (
        <Box
          className="wait"
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeContent: 'center',
            justifyItems: 'center',
            gap: 1,
            p: 2,
            textAlign: 'center',
            color: '#444',
            'canvas[data-painted] + &': { display: 'none' },
          }}
        >
          {wrong ? (
            <>
              {wrong === 'NETWORK' ? t('books.notHere', { n }) : t(`errors.${wrong}`)}
              <Button size="small" onPointerDown={(e) => e.stopPropagation()} onClick={() => setTries((x) => x + 1)}>
                {t('common.retry')}
              </Button>
            </>
          ) : (
            <CircularProgress size={30} aria-label={t('common.loading')} />
          )}
        </Box>
      )}
    </>
  );
}
