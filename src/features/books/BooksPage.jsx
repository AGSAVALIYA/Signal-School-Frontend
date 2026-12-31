import { lazy, Suspense, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Box, Button, IconButton, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import SectionSelect from '../../shared/components/SectionSelect';
import { EmptyState, ListSkeleton, PageHeader, Query } from '../../shared/components/ui';
import { can } from '../../shared/utils/permissions';
import { I } from '../../theme/icons';
import KeepButton from './KeepButton';
import { Cover, openCover } from './Shelf';
import { lastPage, useBooks } from './useBooks';

const BookDialog = lazy(() => import('./BookDialog'));

function Book({ book, onEdit }) {
  const { t } = useTranslation();
  const at = lastPage(book.id);
  const detail = [book.levels.length ? book.levels.join(', ') : t('attendance.allClasses'), t('books.pages', { count: book.pageCount })].join(', ');
  return (
    <Stack component="li" sx={{ gap: 0.5, minWidth: 0 }}>
      <Box
        component={book.ready ? RouterLink : 'div'}
        to={book.ready ? `/books/${book.id}` : undefined}
        sx={{ color: 'inherit', textDecoration: 'none', borderRadius: 3, ...(book.ready && openCover) }}
      >
        <Box className="book-front" sx={{ mb: 1.25 }}>
          <Cover book={book} size="m" />
        </Box>
        <Box component="b" sx={{ display: 'block', lineHeight: 1.3, overflowWrap: 'anywhere' }}>
          {book.title}
        </Box>
        <Box component="small" sx={{ display: 'block', color: 'text.secondary', fontSize: '0.92rem' }}>
          {detail}
          {book.ready && at > 1 && <span style={{ display: 'block' }}>{t('books.lastAt', { n: at })}</span>}
          {!book.ready && <Box sx={{ color: 'warning.dark', fontWeight: 600 }}>{t('books.unfinished')}</Box>}
        </Box>
      </Box>
      <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', ml: -1 }}>
        {book.ready && <KeepButton book={book} />}
        {book.mayEdit && (
          <IconButton onClick={() => onEdit(book)} aria-label={`${t('common.edit')}: ${book.title}`}>
            <I.edit fontSize="small" />
          </IconButton>
        )}
      </Stack>
    </Stack>
  );
}

// All books of the school, or those of a class.
export default function BooksPage() {
  const { t } = useTranslation();
  const { access } = useAuth();
  const [sectionId, setSectionId] = useState(null);
  const [form, setForm] = useState(null); // { book? }
  const q = useBooks(sectionId);
  const add = can(access, 'books.manage') && (
    <Button variant="contained" startIcon={<I.add />} onClick={() => setForm({})}>
      {t('books.add')}
    </Button>
  );
  return (
    <>
      <PageHeader title={t('nav.books')} help={t('help.books')} actions={add} />
      <SectionSelect allowAll value={sectionId} onChange={setSectionId} sx={{ mb: 3, maxWidth: { sm: 280 } }} />
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) =>
          data.length ? (
            <Box
              component="ul"
              sx={{
                listStyle: 'none',
                m: 0,
                p: 0,
                display: 'grid',
                columnGap: 3,
                rowGap: 4,
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(150px, 44%), 1fr))',
                '& > li': { maxWidth: 240 },
              }}
            >
              {data.map((b) => (
                <Book key={b.id} book={b} onEdit={(book) => setForm({ book })} />
              ))}
            </Box>
          ) : (
            <EmptyState icon="books" title={t('books.none')} />
          )
        }
      </Query>
      {form && (
        <Suspense fallback={null}>
          <BookDialog book={form.book} onClose={() => setForm(null)} />
        </Suspense>
      )}
    </>
  );
}
