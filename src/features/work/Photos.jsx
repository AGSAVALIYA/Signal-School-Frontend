import { useId, useState } from 'react';
import { Box, Button, ButtonBase, DialogActions, DialogContent, IconButton, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import AppDialog from '../../shared/components/AppDialog';
import { compressImage } from '../../shared/components/PhotoPicker';
import { useNotify } from '../../shared/hooks/useNotify';
import { I } from '../../theme/icons';

export const MOST = 3; // photos of one activity, as in the API
const TILE = { position: 'relative', width: 104, height: 104, flexShrink: 0, borderRadius: '18px', overflow: 'hidden', bgcolor: 'var(--field)' };
const FILL = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };

// The photos of one activity, small; a tap shows them large, one after the other.
export default function Photos({ photos, name }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(null);
  if (!photos.length) return null;
  const at = Math.min(open ?? 0, photos.length - 1);
  return (
    <>
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        {photos.map((p, i) => (
          <ButtonBase key={p.id} aria-label={t('work.openPhoto', { n: i + 1, name })} onClick={() => setOpen(i)} sx={TILE}>
            <Box component="img" src={p.thumbUrl} alt="" loading="lazy" sx={FILL} />
          </ButtonBase>
        ))}
      </Stack>
      {open !== null && (
        <AppDialog onClose={() => setOpen(null)} maxWidth="md" fullWidth aria-label={name}>
          <DialogContent sx={{ p: 1 }}>
            <Box
              component="img"
              src={photos[at].url}
              alt={t('work.photoOf', { n: at + 1, name })}
              sx={{ width: '100%', height: '72vh', objectFit: 'contain' }}
            />
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            {photos.length > 1 && (
              <Button onClick={() => setOpen((at + 1) % photos.length)} endIcon={<I.chevron />} sx={{ mr: 'auto' }}>
                {t('work.nextPhoto', { n: at + 1, total: photos.length })}
              </Button>
            )}
            <Button variant="contained" onClick={() => setOpen(null)}>
              {t('common.close')}
            </Button>
          </DialogActions>
        </AppDialog>
      )}
    </>
  );
}

const send = (file) => {
  const body = new FormData();
  body.append('photo', file, 'photo.jpg');
  return api.post('/syllabus/photos', body);
};
const forget = (id) => api.delete(`/syllabus/photos/${id}`).catch(() => {}); // one that stays unused is deleted by the server after a day

// Photos that are being added: each is sent at once, while the rest is filled in, so that Save is quick also on slow internet. One that did
// not arrive stays and is sent again with a tap.
//   items: [{ key, preview, id?, state: 'sending' | 'failed' | 'ready' }]
let next = 0;
export function useNewPhotos() {
  const notify = useNotify();
  const [items, setItems] = useState([]);
  const change = (key, values) => setItems((all) => all.map((x) => (x.key === key ? { ...x, ...values } : x)));
  const upload = async ({ key, file }) => {
    change(key, { state: 'sending' });
    try {
      const { data } = await send(file);
      change(key, { state: 'ready', id: data.id });
    } catch (err) {
      change(key, { state: 'failed' });
      notify.error(err);
    }
  };
  const add = async (files) => {
    const fresh = files.map((file) => ({ key: (next += 1), file, preview: URL.createObjectURL(file), state: 'sending' }));
    setItems((all) => [...all, ...fresh]);
    for (const x of fresh) {
      x.file = await compressImage(x.file);
      await upload(x);
    }
    setItems((all) => all.map((x) => ({ ...x, file: fresh.find((y) => y.key === x.key)?.file ?? x.file })));
  };
  const remove = (x) => {
    setItems((all) => all.filter((y) => y.key !== x.key));
    URL.revokeObjectURL(x.preview);
    if (x.id) forget(x.id);
  };
  return {
    items,
    add,
    remove,
    again: upload,
    ids: items.filter((x) => x.id).map((x) => x.id),
    busy: items.some((x) => x.state === 'sending'),
    failed: items.some((x) => x.state === 'failed'),
    // Cancel: what was sent is not needed. After Save: nothing to take back.
    drop: () => items.forEach((x) => x.id && forget(x.id)),
    clear: () => setItems([]),
  };
}

// The tiles of new photos, and the ways to add more: camera, or several at once from the gallery.
export function AddPhotos({ photos, room, name, wrong }) {
  const { t } = useTranslation();
  const id = useId();
  const left = room - photos.items.length;
  const picked = (e) => {
    const files = [...e.target.files].slice(0, left);
    e.target.value = ''; // the same photo can be chosen again
    if (files.length) photos.add(files);
  };
  return (
    <Stack sx={{ gap: 1.25 }}>
      {photos.items.length > 0 && (
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
          {photos.items.map((x, i) => (
            <Box key={x.key} sx={{ ...TILE, ...(x.state === 'failed' && { outline: '3px solid', outlineColor: 'error.main', outlineOffset: -3 }) }}>
              <Box component="img" src={x.preview} alt={t('work.photoOf', { n: i + 1, name })} sx={{ ...FILL, opacity: x.state === 'ready' ? 1 : 0.45 }} />
              {x.state === 'sending' && (
                <Box
                  role="status"
                  aria-label={t('work.sending')}
                  sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'primary.main' }}
                >
                  <Box component={I.upload} sx={{ fontSize: 34, animation: 'wait-turn 1.2s linear infinite' }} />
                </Box>
              )}
              {x.state === 'failed' && (
                <Button
                  size="small"
                  onClick={() => photos.again(x)}
                  sx={{ position: 'absolute', inset: 'auto 4px 4px', minWidth: 0, bgcolor: 'background.paper' }}
                >
                  {t('common.retry')}
                </Button>
              )}
              {x.state !== 'sending' && (
                <IconButton
                  aria-label={t('work.removePhoto', { n: i + 1 })}
                  onClick={() => photos.remove(x)}
                  sx={{
                    position: 'absolute',
                    top: 2,
                    right: 2,
                    width: 44,
                    height: 44,
                    '& svg': { bgcolor: 'rgba(0,0,0,.62)', color: '#fff', borderRadius: '50%', p: '3px', fontSize: 25 },
                  }}
                >
                  <I.close />
                </IconButton>
              )}
            </Box>
          ))}
        </Stack>
      )}
      {left > 0 && (
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
          <input id={`${id}camera`} type="file" accept="image/*" capture="environment" hidden onChange={picked} />
          <input id={`${id}gallery`} type="file" accept="image/*" multiple hidden onChange={picked} data-testid="work-photos" />
          <Button variant={photos.items.length ? 'tonal' : 'contained'} startIcon={<I.camera />} onClick={() => document.getElementById(`${id}camera`).click()}>
            {t('common.takePhoto')}
          </Button>
          <Button variant="tonal" startIcon={<I.upload />} onClick={() => document.getElementById(`${id}gallery`).click()}>
            {t('common.choosePhoto')}
          </Button>
        </Stack>
      )}
      <Box sx={{ color: wrong ? 'error.main' : 'text.secondary', fontSize: '0.95rem' }}>{t('work.howMany', { max: MOST })}</Box>
    </Stack>
  );
}
