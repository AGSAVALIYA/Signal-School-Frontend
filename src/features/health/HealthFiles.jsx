import { useState } from 'react';
import { Box, Button, ButtonBase, DialogActions, DialogContent, IconButton, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useSend } from '../../api/hooks';
import AppDialog from '../../shared/components/AppDialog';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { I } from '../../theme/icons';
import FileInput from './FileInput';
import { MOST, sendAll } from './files';

const TILE = { width: 92, height: 92, borderRadius: '16px', overflow: 'hidden', bgcolor: 'var(--field)', flexDirection: 'column', gap: 0.5, p: 0 };

export const sendFile = (checkId, file) => {
  const body = new FormData();
  body.append('file', file, file.name || 'photo.jpg');
  return api.post(`/health/${checkId}/files`, body);
};

// A photo in full, with the ways to open it alone (to zoom or save it) and to delete it.
function Photo({ file, onDelete, onClose }) {
  const { t } = useTranslation();
  return (
    <AppDialog onClose={onClose} maxWidth="md" fullWidth aria-label={file.name}>
      <DialogContent sx={{ p: 1 }}>
        <Box component="img" src={file.url} alt={file.name} sx={{ width: '100%', maxHeight: '75vh', objectFit: 'contain' }} />
      </DialogContent>
      <DialogActions sx={{ p: 2, flexWrap: 'wrap' }}>
        {onDelete && (
          <Button color="error" onClick={onDelete} sx={{ mr: 'auto' }}>
            {t('common.delete')}
          </Button>
        )}
        <Button component="a" href={file.url} target="_blank" rel="noopener">
          {t('health.openAlone')}
        </Button>
        <Button variant="contained" onClick={onClose}>
          {t('common.close')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

// The photos and PDFs of a check-up. `canChange`: more can be added, and wrong ones deleted.
export default function HealthFiles({ check, canChange, invalidate }) {
  const { t } = useTranslation();
  const run = useAction();
  const notify = useNotify();
  const confirm = useConfirm();
  const [open, setOpen] = useState(null);
  const add = useSend((file) => sendFile(check.id, file), { invalidate });
  const remove = useSend((id) => api.delete(`/health/files/${id}`), { invalidate });
  const files = check.files ?? [];
  const askDelete = async (file) => {
    if (!(await confirm({ title: t('health.deleteFile', { name: file.name }), danger: true, confirmLabel: t('common.delete') }))) return;
    setOpen(null);
    run(() => remove.mutateAsync(file.id));
  };
  const more = canChange && files.length < MOST;
  if (!files.length && !more) return null;
  return (
    <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center', mt: 1 }}>
      {files.map((file) =>
        file.kind === 'photo' ? (
          <ButtonBase key={file.id} aria-label={t('health.openFile', { name: file.name })} onClick={() => setOpen(file)} sx={TILE}>
            <Box component="img" src={file.thumbUrl} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </ButtonBase>
        ) : (
          <Stack key={file.id} direction="row" sx={{ alignItems: 'center' }}>
            <Button component="a" href={file.url} target="_blank" rel="noopener" variant="tonal" startIcon={<I.pdf />} sx={{ maxWidth: 230 }}>
              <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {file.name}
              </Box>
            </Button>
            {canChange && (
              <IconButton aria-label={`${t('common.delete')}: ${file.name}`} onClick={() => askDelete(file)}>
                <I.delete />
              </IconButton>
            )}
          </Stack>
        ),
      )}
      {more && (
        <FileInput
          onFiles={async (chosen) => {
            const { failed, error } = await sendAll(chosen, (file) => add.mutateAsync(file));
            if (failed.length) notify.error(error);
            else notify.success(t('common.saved'));
          }}
        >
          {(choose, busy) => (
            <Button startIcon={<I.attach />} onClick={choose} disabled={busy || add.isPending}>
              {busy || add.isPending ? t('common.saving') : t('health.addFile')}
            </Button>
          )}
        </FileInput>
      )}
      {open && <Photo file={open} onDelete={canChange ? () => askDelete(open) : undefined} onClose={() => setOpen(null)} />}
    </Stack>
  );
}
