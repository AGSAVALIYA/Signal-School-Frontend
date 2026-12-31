import { Link as RouterLink } from 'react-router';
import { Box, Button } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { Section } from '../../shared/components/pieces';
import { SPRING } from '../../shared/motion/springs';
import { I } from '../../theme/icons';
import Sheet from './Sheet';
import { useKept } from './store';
import { useBooks } from './useBooks';

// A book seen from the front: its first page, with the fold of the cover at the spine.
const Look = styled('span')(({ theme: th }) => ({
  position: 'relative',
  display: 'block',
  width: '100%',
  overflow: 'hidden',
  borderRadius: '4px 10px 10px 4px',
  backgroundColor: '#fffdf8',
  boxShadow: '0 1px 3px rgba(0,0,0,.25), 0 6px 16px rgba(0,0,0,.16)',
  transition: `transform ${SPRING.normal}`,
  transformOrigin: '0 50%',
  '& canvas': { display: 'block', width: '100%', height: '100%', objectFit: 'cover' },
  '&::after': {
    content: '""',
    position: 'absolute',
    inset: 0,
    background: 'linear-gradient(90deg, rgba(0,0,0,.2), rgba(255,255,255,.35) 2.5%, rgba(0,0,0,.14) 5%, transparent 9%)',
  },
  '& .here': {
    position: 'absolute',
    right: 6,
    bottom: 6,
    zIndex: 1,
    display: 'grid',
    borderRadius: '50%',
    backgroundColor: '#fff',
    color: th.palette.success.main,
  },
}));

export function Cover({ book, size = 's' }) {
  const { kept } = useKept();
  return (
    <Look style={{ aspectRatio: `1 / ${book.ratio}` }}>
      {book.ready && <Sheet book={book} n={1} size={size} decorative />}
      {kept.includes(book.id) && (
        <span className="here">
          <I.done />
        </span>
      )}
    </Look>
  );
}

// The cover opens a little under the finger.
export const openCover = { '&:hover .book-front > span, &:active .book-front > span': { transform: 'perspective(900px) rotateY(-14deg) scale(1.02)' } };

const Row = styled('div')({ display: 'flex', gap: 16, overflowX: 'auto', padding: '4px 4px 14px', margin: '0 -4px', scrollbarWidth: 'thin' });

// The books of a class in one line, e.g. beside its syllabus. Nothing when there are none.
export default function Shelf({ sectionId, sx }) {
  const { t } = useTranslation();
  const { data } = useBooks(sectionId);
  const books = (data?.data ?? []).filter((b) => b.ready);
  if (!books.length) return null;
  return (
    <Section
      title={t('nav.books')}
      sx={sx}
      action={
        <Button size="small" component={RouterLink} to="/books" endIcon={<I.chevron />}>
          {t('books.all')}
        </Button>
      }
    >
      <Row tabIndex={0} role="region" aria-label={t('nav.books')}>
        {books.map((b) => (
          <Box
            key={b.id}
            component={RouterLink}
            to={`/books/${b.id}`}
            sx={{
              flex: '0 0 104px',
              color: 'inherit',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.92rem',
              lineHeight: 1.3,
              borderRadius: 2,
              ...openCover,
            }}
          >
            <Box component="span" className="book-front" sx={{ display: 'block', mb: 1 }}>
              <Cover book={b} />
            </Box>
            <Box component="span" sx={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {b.title}
            </Box>
          </Box>
        ))}
      </Row>
    </Section>
  );
}
