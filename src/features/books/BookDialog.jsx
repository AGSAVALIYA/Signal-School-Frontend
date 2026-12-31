import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  LinearProgress,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useGet } from '../../api/hooks';
import { keyring, withKey } from '../../api/once';
import { invalidate } from '../../api/queryClient';
import { useAuth } from '../../app/AuthContext';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useNotify } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { I } from '../../theme/icons';
import { findUnfinished, fits, isStopped, openPdf, patiently, rememberPdf, sendPages, titleFrom } from './pdf';

const INV = ['/books'];
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Which classes the book is for. None chosen = all of them. Classes of the book that this school does not have (another
// school of the trust does) stay on it.
function Levels({ value, onChange, disabled }) {
  const { t } = useTranslation();
  const own = (useGet('/grades').data?.data ?? []).map((g) => g.name);
  const names = [...own, ...value.filter((v) => !own.some((o) => same(o, v)))];
  const choice = (key, label, on, toggle) => (
    <Button
      key={key}
      variant={on ? 'contained' : 'tonal'}
      startIcon={on ? <I.tick /> : undefined}
      aria-pressed={on}
      disabled={disabled}
      onClick={toggle}
      sx={{ minHeight: 44, py: 0.5, px: 2 }}
    >
      {label}
    </Button>
  );
  return (
    <Box role="group" aria-label={t('books.form.classes')}>
      <Typography sx={{ fontWeight: 700, mb: 1 }}>{t('books.form.classes')}</Typography>
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        {choice('', t('books.form.allClasses'), !value.length, () => onChange([]))}
        {names.map((name) => {
          const on = value.some((v) => same(v, name));
          return choice(name, name, on, () => onChange(on ? value.filter((v) => !same(v, name)) : [...value, name]));
        })}
      </Stack>
    </Box>
  );
}

// "Page 12 of 48", with the page that was just made.
function Progress({ title, state, pages }) {
  const { t } = useTranslation();
  const { done, picture, waiting, error } = state;
  const text = t('books.form.progress', { page: Math.min(done + 1, pages), pages });
  // The button that was pressed is gone: without a new place for the cursor, Escape would no longer be heard.
  const box = useRef(null);
  useEffect(() => box.current.focus(), []);
  return (
    <Stack ref={box} tabIndex={-1} sx={{ gap: 2, alignItems: 'center', textAlign: 'center', outline: 'none' }}>
      <Box sx={{ height: 260, display: 'grid', placeItems: 'center', width: '100%', borderRadius: '20px', bgcolor: 'primary.light', p: 1.5 }}>
        {picture && (
          <Box component="img" src={picture} alt="" sx={{ maxHeight: 236, maxWidth: '100%', minWidth: 0, borderRadius: '6px', bgcolor: 'background.paper' }} />
        )}
      </Box>
      <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{title}</Typography>
      <Box sx={{ width: '100%' }}>
        <LinearProgress variant="determinate" value={(100 * done) / pages} aria-label={text} />
        <Typography role="status" sx={{ mt: 1 }}>
          {text}
        </Typography>
      </Box>
      {error ? (
        <Alert severity="error" sx={{ textAlign: 'start', width: '100%' }}>
          <Problem error={error} /> {t('books.form.laterText')}
        </Alert>
      ) : waiting ? (
        <Alert severity="warning" sx={{ textAlign: 'start', width: '100%' }}>
          {t('books.form.waiting')}
        </Alert>
      ) : (
        <Typography sx={{ color: 'text.secondary' }}>{t('books.form.stayOpen')}</Typography>
      )}
    </Stack>
  );
}

// What is wrong: with the PDF (our own words) or an answer of the server.
function Problem({ error }) {
  const { t } = useTranslation();
  const { code, params } = error;
  if (/^(pdf|other)/.test(code)) return t(`books.form.problems.${code}`, params);
  return t(`errors.${code || 'INTERNAL'}`, { ...params, defaultValue: t('errors.INTERNAL') });
}

// The screen stays on while pages are made: a phone that falls asleep stops working on them.
function useAwake(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return undefined;
    let lock;
    let over = false;
    const ask = () =>
      document.visibilityState === 'visible' &&
      navigator.wakeLock.request('screen').then(
        (l) => (over ? l.release() : (lock = l)),
        () => {},
      );
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', ask);
      lock?.release().catch(() => {});
    };
  }, [on]);
}

const NOTHING = { done: 0, picture: null, waiting: false, error: null };

// Makes the pages of an opened PDF into pictures, one by one, and sends them. `state` is null until it starts.
function useUpload(onDone) {
  const [state, setState] = useState(null);
  const job = useRef(null); // { stop, id }: the work going on
  const picture = useRef(null);
  const change = (more) => setState((s) => ({ ...(s ?? NOTHING), ...more }));
  const show = (blob) => {
    if (picture.current) URL.revokeObjectURL(picture.current);
    picture.current = blob ? URL.createObjectURL(blob) : null;
    return picture.current;
  };
  useEffect(
    () => () => {
      job.current?.stop.abort();
      if (picture.current) URL.revokeObjectURL(picture.current);
    },
    [],
  );

  // `getId` makes the book on the server, or names the unfinished one.
  const start = async (pdf, getId) => {
    const stop = new AbortController();
    const mine = { stop, id: job.current?.id };
    job.current = mine;
    change({ error: null, waiting: false });
    const options = { signal: stop.signal, onWait: (waiting) => change({ waiting }) };
    try {
      mine.id ??= await patiently(getId, options);
      rememberPdf(mine.id, pdf.id);
      const { missing } = (await patiently(() => api.get(`/books/${mine.id}`), options)).data;
      let done = pdf.pages - missing.length;
      change({ done });
      await sendPages(pdf, mine.id, missing, { ...options, onPage: (_, blob) => change({ done: (done += 1), picture: show(blob) }) });
      await patiently(() => api.patch(`/books/${mine.id}`, { ready: true }), options);
      rememberPdf(mine.id, null);
      job.current = null;
      await onDone();
    } catch (error) {
      if (!isStopped(error)) change({ error, waiting: false });
    }
  };
  // The id of the book that has been begun, when there is one and it is not finished meanwhile.
  const stop = () => {
    const { current } = job;
    current?.stop.abort();
    job.current = null;
    return current?.id;
  };
  return { state, start, stop, running: () => Boolean(job.current) };
}

function FileChooser({ pdf, reading, disabled, onFile }) {
  const { t } = useTranslation();
  const input = useRef(null);
  return (
    <Box>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        data-testid="book-pdf"
        onChange={(e) => {
          const [file] = e.target.files;
          e.target.value = ''; // the same file again, after an error
          if (file) onFile(file);
        }}
      />
      <Button variant={pdf ? 'tonal' : 'contained'} startIcon={<I.upload />} disabled={disabled || reading} onClick={() => input.current.click()} fullWidth>
        {t(pdf ? 'books.form.otherPdf' : 'books.form.choosePdf')}
      </Button>
      {reading && (
        <Box sx={{ mt: 1.5 }}>
          <LinearProgress aria-label={t('books.form.reading')} />
          <Typography sx={{ mt: 1, color: 'text.secondary' }}>{t('books.form.reading')}</Typography>
        </Box>
      )}
      {pdf && !reading && (
        <Typography role="status" sx={{ mt: 1, overflowWrap: 'anywhere' }}>
          {pdf.name}, {t('books.form.pages', { count: pdf.pages })}
        </Typography>
      )}
    </Box>
  );
}

// Adds a book from a PDF, goes on with an unfinished one (`book.ready` is false), or changes what is said about a book.
export default function BookDialog({ book, onClose }) {
  const { t } = useTranslation();
  const { me, role } = useAuth();
  const notify = useNotify();
  const confirm = useConfirm();
  const editing = Boolean(book?.ready);
  const [form, setForm] = useState({ title: book?.title ?? '', levels: book?.levels ?? [], forAll: Boolean(book?.forAll) });
  const [touched, setTouched] = useState(false);
  const [wrong, setWrong] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pdf, setPdf] = useState(null);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState(null);
  const [once] = useState(keyring);
  const books = useGet(book ? null : '/books').data?.data ?? [];
  const opened = useRef(null);
  const gone = useRef(false);
  const upload = useUpload(async () => {
    await invalidate(INV);
    notify.success(t('books.form.added', { title: form.title.trim() }));
    onClose();
  });
  const sending = Boolean(upload.state);
  useUnsaved(sending || reading);
  useAwake(sending && !upload.state.error);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      opened.current?.close();
    };
  }, []);

  const change = (more) => {
    setTouched(true);
    setForm((f) => ({ ...f, ...more }));
  };

  // A new book, or one begun earlier with the same PDF.
  const begun = book ?? (pdf && findUnfinished(books, pdf, form.title));

  const choose = async (file) => {
    setProblem(null);
    setReading(true);
    try {
      const next = await openPdf(file);
      if (gone.current) return next.close();
      if (book && !fits(book, next)) {
        next.close();
        throw Object.assign(new Error('otherPdf'), { code: 'otherPdf', params: { title: book.title, count: book.pageCount } });
      }
      opened.current?.close();
      opened.current = next;
      setPdf({ ...next, name: file.name });
      const before = !book && findUnfinished(books, next, titleFrom(file.name));
      if (before) setForm({ title: before.title, levels: before.levels, forAll: before.forAll });
      else if (!book) setForm((f) => ({ ...f, title: touched && f.title.trim() ? f.title : titleFrom(file.name) }));
      setWrong(null);
    } catch (err) {
      if (!gone.current) setProblem(err);
    } finally {
      if (!gone.current) setReading(false);
    }
    return undefined;
  };

  const values = () => ({ title: form.title.trim(), levels: form.levels, forAll: form.forAll });
  const changes = (from) => Object.fromEntries(Object.entries(values()).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(from[k])));

  const send = () => {
    const from = begun;
    upload.start(pdf, async () => {
      if (!from) {
        const body = { ...values(), pageCount: pdf.pages };
        return (await api.post('/books', body, withKey(once.keyFor(body)))).data.id;
      }
      const more = changes(from);
      if (Object.keys(more).length) await api.patch(`/books/${from.id}`, more);
      return from.id;
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setWrong('REQUIRED');
    if (!editing) return pdf && send();
    setSaving(true);
    try {
      await api.patch(`/books/${book.id}`, changes(book));
      await invalidate(INV);
      notify.success(t('common.saved'));
      return onClose();
    } catch (err) {
      setSaving(false);
      return notify.error(err);
    }
  };

  const remove = async (id) => {
    setSaving(true);
    try {
      await api.delete(`/books/${id}`);
    } catch (err) {
      if (err.code !== 'NOT_FOUND') {
        notify.error(err);
        setSaving(false);
        return false;
      }
    }
    rememberPdf(id, null);
    await invalidate(INV);
    return true;
  };

  const askDelete = async () => {
    const ok = await confirm({
      title: t('books.form.deleteTitle', { title: book.title }),
      text: t('books.form.deleteText'),
      danger: true,
      confirmLabel: t('common.delete'),
    });
    if (!ok || !(await remove(book.id))) return;
    notify.success(t('books.form.deleted'));
    onClose();
  };

  // Cancel, Escape and the phone's back button while pages are sent.
  const askStop = async () => {
    const ok = await confirm({
      title: t('books.form.stopTitle'),
      text: t('books.form.stopText'),
      danger: true,
      confirmLabel: t('books.form.stop'),
      cancelLabel: t('books.form.goOn'),
    });
    if (!ok || !upload.running()) return; // finished while the question was open
    const id = upload.stop();
    if (id) await remove(id);
    onClose();
  };

  const later = async () => {
    upload.stop();
    invalidate(INV);
    onClose();
  };

  const maySayAll = role === 'owner' && me.schools.length > 1;
  const heading = t(editing ? 'books.form.edit' : book ? 'books.form.continue' : 'books.form.add');
  const dirty = editing ? Object.keys(changes(book)).length > 0 : touched || Boolean(pdf);

  if (sending)
    return (
      <AppDialog onClose={askStop} maxWidth="xs" fullWidth aria-labelledby="book-dialog-title">
        <DialogTitle id="book-dialog-title">{heading}</DialogTitle>
        <DialogContent>
          <Progress title={form.title} state={upload.state} pages={pdf.pages} />
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1, flexWrap: 'wrap' }}>
          <Button color="error" disabled={saving} onClick={askStop}>
            {t('books.form.stop')}
          </Button>
          {upload.state.error && (
            <>
              <Button onClick={later}>{t('common.later')}</Button>
              <Button variant="contained" onClick={send}>
                {t('common.retry')}
              </Button>
            </>
          )}
        </DialogActions>
      </AppDialog>
    );

  return (
    <AppDialog onClose={onClose} unsaved={dirty} maxWidth="xs" fullWidth aria-labelledby="book-dialog-title">
      <DialogTitle id="book-dialog-title">{heading}</DialogTitle>
      <DialogContent>
        <Stack component="form" id="book-form" onSubmit={submit} noValidate sx={{ gap: 2.5, pt: 1 }}>
          {!editing && (
            <>
              <Typography sx={{ color: 'text.secondary' }}>{book ? t('books.form.continueText', { title: book.title }) : t('books.form.addText')}</Typography>
              <FileChooser pdf={pdf} reading={reading} onFile={choose} />
              {problem && (
                <Alert severity="error">
                  <Problem error={problem} />
                </Alert>
              )}
              {!book && begun && <Alert severity="info">{t('books.form.begun')}</Alert>}
            </>
          )}
          {(editing || pdf) && (
            <>
              <TextField
                label={t('books.form.title')}
                value={form.title}
                onChange={(e) => {
                  setWrong(null);
                  change({ title: e.target.value });
                }}
                error={Boolean(wrong)}
                helperText={wrong ? t(`fieldErrors.${wrong}`) : undefined}
                slotProps={{ htmlInput: { maxLength: 120 } }}
              />
              <Levels value={form.levels} onChange={(levels) => change({ levels })} />
              {maySayAll && (
                <FormControlLabel
                  control={<Switch checked={form.forAll} onChange={(e) => change({ forAll: e.target.checked })} />}
                  label={t('books.form.forAll')}
                  sx={{ gap: 1, mx: 0 }}
                />
              )}
            </>
          )}
          {book && (
            <Button color="error" startIcon={<I.delete />} disabled={saving} onClick={askDelete} sx={{ alignSelf: 'start' }}>
              {t('books.form.delete')}
            </Button>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <DialogCancel />
        <Button type="submit" form="book-form" variant="contained" disabled={saving || reading || (editing ? !dirty : !pdf)}>
          {saving ? t('common.saving') : t(editing ? 'common.save' : begun ? 'books.form.goOn' : 'books.form.addButton')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}
