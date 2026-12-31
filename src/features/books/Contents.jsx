import { useCallback, useState } from 'react';
import { Box, Button, Dialog, IconButton, MenuItem, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useSend } from '../../api/hooks';
import { Row, Rows } from '../../shared/components/pieces';
import Segments from '../../shared/components/Segments';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useAction } from '../../shared/hooks/useNotify';
import { monthName, todayISO } from '../../shared/utils/format';
import { I } from '../../theme/icons';
import Sheet from './Sheet';

// One page, small. Only what comes into sight is loaded.
function Thumb({ ref, book, n, label, on, onPick }) {
  const { t } = useTranslation();
  const [near, setNear] = useState(false);
  const box = useCallback(
    (el) => {
      if (!el) return undefined;
      ref?.(el);
      const look = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '200px' });
      look.observe(el);
      return () => look.disconnect();
    },
    [ref],
  );
  return (
    <Box
      component="button"
      type="button"
      ref={box}
      onClick={() => onPick(n)}
      aria-label={t('books.page', { n: label })}
      aria-current={on ? 'page' : undefined}
      sx={{
        p: 0.5,
        border: 0,
        borderRadius: 2,
        bgcolor: on ? 'primary.main' : 'transparent',
        color: on ? 'primary.contrastText' : 'text.primary',
        font: 'inherit',
        fontWeight: 600,
        cursor: 'pointer',
        '&:hover': { bgcolor: on ? 'primary.main' : 'primary.light' },
        '& canvas': { display: 'block', width: '100%', height: '100%' },
      }}
    >
      <Box
        component="span"
        sx={{ position: 'relative', display: 'block', bgcolor: '#fffdf8', borderRadius: 1, overflow: 'hidden', boxShadow: 1, aspectRatio: `1 / ${book.ratio}` }}
      >
        {near && <Sheet book={book} n={n} size="s" decorative />}
      </Box>
      {label}
    </Box>
  );
}

// The principal says what stands on the open page. Topics written as in the syllabus get a button there that leads here.
function AddEntry({ book, n, label }) {
  const { t } = useTranslation();
  const run = useAction();
  const [form, setForm] = useState(null);
  const save = useSend((contents) => api.patch(`/books/${book.id}`, { contents }), { invalidate: ['/books'] });
  if (!form)
    return (
      <Button startIcon={<I.add />} onClick={() => setForm({ title: '', month: '', topics: '' })} sx={{ mt: 1.5 }}>
        {t('books.addEntry', { n: label })}
      </Button>
    );
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const topics = form.topics.split('\n').map((x) => x.trim()).filter(Boolean); // prettier-ignore
    const entry = { page: n, title: form.title.trim(), ...(form.month && { month: form.month }), ...(topics.length && { topics }) };
    if (await run(() => save.mutateAsync([...book.contents, entry]), t('common.saved'))) setForm(null);
  };
  return (
    <Stack component="form" onSubmit={submit} sx={{ gap: 2, mt: 2 }}>
      <TextField label={t('books.entryTitle')} value={form.title} onChange={set('title')} required autoFocus slotProps={{ htmlInput: { maxLength: 200 } }} />
      <TextField
        select
        label={t('books.entryMonth')}
        value={form.month}
        onChange={set('month')}
        slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
      >
        <MenuItem value="">–</MenuItem>
        {Array.from({ length: 12 }, (_, i) => (
          <MenuItem key={i} value={i + 1}>
            {monthName(i + 1)}
          </MenuItem>
        ))}
      </TextField>
      <TextField label={t('books.entryTopics')} helperText={t('books.entryTopicsHelp')} value={form.topics} onChange={set('topics')} multiline minRows={2} />
      <Stack direction="row" sx={{ gap: 1 }}>
        <Button onClick={() => setForm(null)}>{t('common.cancel')}</Button>
        <Button type="submit" variant="contained" disabled={save.isPending || !form.title.trim()}>
          {t('common.save')}
        </Button>
      </Stack>
    </Stack>
  );
}

// What is where in the book: its list of contents, and all pages small.
export default function Contents({ book, n, labelOf, onPick, onClose }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const run = useAction();
  const [view, setView] = useState(book.contents.length || book.mayEdit ? 'list' : 'pages');
  const here = useCallback((el) => el?.scrollIntoView({ block: 'center' }), []);
  const save = useSend((contents) => api.patch(`/books/${book.id}`, { contents }), { invalidate: ['/books'] });
  const month = Number(todayISO().slice(5, 7));
  const at = book.contents.findLast((c) => c.page <= n);
  const remove = async (entry) => {
    if (await confirm({ title: t('books.removeEntry', { name: entry.title }), confirmLabel: t('common.delete'), danger: true }))
      await run(() => save.mutateAsync(book.contents.filter((c) => c !== entry)), t('common.saved'));
  };
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="book-contents" slotProps={{ paper: { sx: { height: '88vh' } } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', p: 1.5, pl: 3 }}>
        <Box component="h2" id="book-contents" sx={{ typography: 'h2', m: 0, flex: 1 }}>
          {t('books.contents')}
        </Box>
        <IconButton onClick={onClose} aria-label={t('common.close')}>
          <I.close />
        </IconButton>
      </Box>
      <Segments
        value={view}
        onChange={setView}
        aria-label={t('books.contents')}
        items={[
          { value: 'list', label: t('books.list') },
          { value: 'pages', label: t('books.allPages') },
        ]}
        sx={{ mx: 2, mb: 1.5, flexShrink: 0 }}
      />
      <Box sx={{ overflowY: 'auto', p: 2, pt: 0.5, flex: 1 }}>
        {view === 'list' ? (
          <>
            {!book.contents.length && <Box sx={{ color: 'text.secondary' }}>{t('books.noContents')}</Box>}
            <Rows sx={{ '& .row': { flex: 1, bgcolor: 'transparent' } }}>
              {book.contents.map((c, i) => (
                <Box
                  key={i}
                  ref={c === at ? here : undefined}
                  sx={{ display: 'flex', alignItems: 'center', bgcolor: c.month === month ? 'primary.light' : 'background.paper' }}
                >
                  <Row
                    onClick={() => onPick(c.page)}
                    title={c.title}
                    detail={c.month === month ? t('syllabus.thisMonth') : undefined}
                    aria-current={c === at ? 'page' : undefined}
                    end={labelOf(c.page)}
                  />
                  {book.mayEdit && (
                    <IconButton onClick={() => remove(c)} disabled={save.isPending} aria-label={`${t('common.delete')}: ${c.title}`}>
                      <I.delete fontSize="small" />
                    </IconButton>
                  )}
                </Box>
              ))}
            </Rows>
            {book.mayEdit && <AddEntry book={book} n={n} label={labelOf(n)} />}
          </>
        ) : (
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))' }}>
            {Array.from({ length: book.pageCount }, (_, i) => (
              <Thumb key={i} ref={i + 1 === n ? here : undefined} book={book} n={i + 1} label={labelOf(i + 1)} on={i + 1 === n} onPick={onPick} />
            ))}
          </Box>
        )}
      </Box>
    </Dialog>
  );
}
