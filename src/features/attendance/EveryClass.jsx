import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Section } from '../../shared/components/pieces';
import { Query } from '../../shared/components/ui';
import { hasRows } from './registerCounts';

// The registers of all classes, one below the other, each the same as when the class is opened alone. A school has thousands of cells in
// a month, so a class is drawn when it comes near the screen; for paper all of them are, just before it is printed.
export default function EveryClass({ classes, registers, children }) {
  const { t } = useTranslation();
  const [seen, setSeen] = useState(() => new Set());
  const [paper, setPaper] = useState(false);
  const places = useRef(new Map());
  const ids = classes.map((c) => c.id).join();
  useEffect(() => {
    const all = () => flushSync(() => setPaper(true));
    window.addEventListener('beforeprint', all);
    return () => window.removeEventListener('beforeprint', all);
  }, []);
  useEffect(() => {
    const watcher = new IntersectionObserver(
      (found) => {
        const near = found.filter((x) => x.isIntersecting).map((x) => Number(x.target.dataset.section));
        if (near.length) setSeen((before) => new Set([...before, ...near]));
      },
      { rootMargin: '900px 0px' },
    );
    places.current.forEach((place) => watcher.observe(place));
    return () => watcher.disconnect();
  }, [ids]);
  return classes.map((c, i) => {
    const q = registers[i];
    const data = q.data?.data;
    const drawn = paper || seen.has(c.id);
    return (
      <Box
        key={c.id}
        data-section={c.id}
        ref={(place) => {
          if (place) places.current.set(c.id, place);
          else places.current.delete(c.id);
        }}
        // On paper a new page for each class; one that has nothing to show gets none.
        className={data && !hasRows(data) ? 'no-print' : undefined}
        sx={{ mt: 4, ...(!drawn && { minHeight: 90 + 38 * c.children }), '@media print': { mt: 0, breakBefore: 'page' } }}
      >
        <Box className="no-print">
          <Section title={c.name} note={t('students.count', { count: c.children })} />
        </Box>
        {drawn && <Query q={q}>{() => children(data)}</Query>}
      </Box>
    );
  });
}
