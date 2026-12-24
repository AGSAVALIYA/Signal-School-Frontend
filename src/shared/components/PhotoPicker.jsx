import { useEffect, useId, useMemo, useState } from 'react';
import { Avatar, Box, Button, ButtonBase, ListItemIcon, Menu, MenuItem } from '@mui/material';
import imageCompression from 'browser-image-compression';
import { useTranslation } from 'react-i18next';
import { initials } from '../utils/format';
import { I } from '../../theme/icons';

// Compresses on the phone before upload (≈200 KB), so photos upload fast on slow networks.
export const compressImage = (file) =>
  imageCompression(file, { maxSizeMB: 0.2, maxWidthOrHeight: 1280, useWebWorker: true, fileType: 'image/jpeg' }).catch(() => file);

// Phones get the choice between camera and gallery (many Android versions show only one of them otherwise).
const touch = () => window.matchMedia?.('(pointer: coarse)').matches;

export function PhotoInput({ onFile, children }) {
  const { t } = useTranslation();
  const id = useId();
  const [anchor, setAnchor] = useState(null);
  const choose = (source) => {
    setAnchor(null);
    document.getElementById(`${id}${source}`).click();
  };
  const open = (e) => (touch() ? setAnchor(e.currentTarget) : choose('gallery'));
  const picked = async (e) => {
    const [file] = e.target.files;
    // Choosing the same photo again (after an error, or after removing it) must work too.
    e.target.value = '';
    if (file) onFile(await compressImage(file));
  };
  return (
    <>
      <input id={`${id}camera`} type="file" accept="image/*" capture="environment" hidden onChange={picked} />
      <input id={`${id}gallery`} type="file" accept="image/*" hidden onChange={picked} />
      {children(open)}
      <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}>
        <MenuItem onClick={() => choose('camera')} sx={{ minHeight: 48 }}>
          <ListItemIcon>
            <I.camera />
          </ListItemIcon>
          {t('common.takePhoto')}
        </MenuItem>
        <MenuItem onClick={() => choose('gallery')} sx={{ minHeight: 48 }}>
          <ListItemIcon>
            <I.upload />
          </ListItemIcon>
          {t('common.choosePhoto')}
        </MenuItem>
      </Menu>
    </>
  );
}

// Avatar with a camera button that uploads immediately via onUpload(file).
export default function PhotoPicker({ url, name, onUpload, size = 96, disabled }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const upload = async (file) => {
    setBusy(true);
    try {
      await onUpload(file);
    } finally {
      setBusy(false);
    }
  };
  return (
    <PhotoInput onFile={upload}>
      {(open) => (
        // The whole picture is the button; the little camera only says so and leaves the face free.
        <ButtonBase
          aria-label={disabled ? undefined : t('common.changePhoto')}
          disabled={disabled || busy}
          onClick={open}
          component={disabled ? 'span' : 'button'}
          sx={{ position: 'relative', width: size, height: size, flexShrink: 0, borderRadius: '50%' }}
        >
          <Avatar src={url || undefined} alt={name} sx={{ width: size, height: size, fontSize: size / 3 }}>
            {initials(name)}
          </Avatar>
          {!disabled && (
            <Box
              component="span"
              aria-hidden
              sx={{
                position: 'absolute',
                right: -6,
                bottom: -6,
                display: 'grid',
                placeItems: 'center',
                width: 28,
                height: 28,
                borderRadius: '50%',
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                border: 2,
                borderColor: 'background.default',
              }}
            >
              <Box component={I.camera} sx={{ fontSize: 16, ...(busy && { animation: 'wait-turn 1.2s linear infinite' }) }} />
            </Box>
          )}
        </ButtonBase>
      )}
    </PhotoInput>
  );
}

// `replaces`: there is a saved photo, and a new one takes its place.
export function PhotoField({ file, onChange, replaces }) {
  const { t } = useTranslation();
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  return (
    <PhotoInput onFile={onChange}>
      {(open) => (
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <Button variant="tonal" startIcon={<I.camera />} onClick={open}>
            {file || replaces ? t('common.changePhoto') : t('common.addPhoto')}
          </Button>
          {file && <Box component="img" src={preview} alt="" sx={{ height: 64, borderRadius: '12px' }} />}
          {file && <Button onClick={() => onChange(null)}>{t('common.removePhoto')}</Button>}
        </Box>
      )}
    </PhotoInput>
  );
}
