import { useState } from 'react';
import { Box, Button, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useGet, useSend } from '../../api/hooks';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { Row, Rows, Section } from '../../shared/components/pieces';
import { Loading, Query } from '../../shared/components/ui';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { fmtDate } from '../../shared/utils/format';
import { I } from '../../theme/icons';
import FileInput from '../health/FileInput';
import { sendAll } from '../health/files';

// As in the API.
const TYPES = [
  'aadhaar',
  'birth_certificate',
  'transfer_certificate',
  'caste_certificate',
  'income_certificate',
  'domicile_certificate',
  'ration_card',
  'bank_passbook',
  'disability_certificate',
  'parent_id',
  'other',
];

function AddDialog({ onSend, onClose }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [type, setType] = useState('');
  const [title, setTitle] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const ready = type && files.length > 0 && (type !== 'other' || title.trim());
  const save = async () => {
    setBusy(true);
    const { failed, error } = await sendAll(files, (file) => onSend({ type, title: title.trim(), file }));
    setBusy(false);
    if (!failed.length) {
      notify.success(t('common.saved'));
      return onClose();
    }
    setFiles(failed); // what arrived is not sent again
    return notify.error(error);
  };
  return (
    <AppDialog onClose={onClose} unsaved={files.length > 0} fullWidth aria-labelledby="document-title">
      <DialogTitle id="document-title">{t('documents.add')}</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2, pt: 1 }}>
          <TextField select label={t('documents.type')} value={type} onChange={(e) => setType(e.target.value)} fullWidth>
            {TYPES.map((x) => (
              <MenuItem key={x} value={x}>
                {t(`documents.types.${x}`)}
              </MenuItem>
            ))}
          </TextField>
          {type === 'other' && (
            <TextField label={t('documents.title')} value={title} onChange={(e) => setTitle(e.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }} />
          )}
          <FileInput onFiles={(chosen) => setFiles((all) => [...all, ...chosen])}>
            {(choose, reading) => (
              <Button variant="tonal" startIcon={<I.attach />} onClick={choose} disabled={reading || busy} sx={{ alignSelf: 'flex-start' }}>
                {reading ? t('common.loading') : t('health.addFile')}
              </Button>
            )}
          </FileInput>
          {files.map((file, i) => (
            <Stack key={`${file.name}${i}`} direction="row" sx={{ alignItems: 'center', gap: 1 }}>
              <Typography sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{file.name || t('common.takePhoto')}</Typography>
              <Button color="error" disabled={busy} onClick={() => setFiles((all) => all.filter((x) => x !== file))}>
                {t('common.delete')}
              </Button>
            </Stack>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <DialogCancel />
        <Button variant="contained" size="large" disabled={!ready || busy} onClick={save}>
          {t(busy ? 'common.saving' : 'common.save')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

// One paper. Its link is asked for when it is opened, and is gone again with the window.
function Paper({ doc, title, onDelete, onClose }) {
  const { t } = useTranslation();
  const q = useGet(`/documents/${doc.id}`, undefined, { gcTime: 0, staleTime: 0 });
  return (
    <AppDialog onClose={onClose} maxWidth="md" fullWidth aria-labelledby="paper-title">
      <DialogTitle id="paper-title">{title}</DialogTitle>
      <DialogContent sx={{ p: 1, textAlign: 'center' }}>
        <Query q={q} loading={<Loading />}>
          {({ data }) =>
            data.kind === 'photo' ? (
              <Box component="img" src={data.url} alt={title} sx={{ width: '100%', maxHeight: '70vh', objectFit: 'contain' }} />
            ) : (
              <Button component="a" href={data.url} target="_blank" rel="noopener" variant="tonal" size="large" startIcon={<I.pdf />} sx={{ my: 3 }}>
                {t('documents.openPdf')}
              </Button>
            )
          }
        </Query>
      </DialogContent>
      <DialogActions sx={{ p: 2, flexWrap: 'wrap' }}>
        {doc.canDelete && (
          <Button color="error" onClick={onDelete} sx={{ mr: 'auto' }}>
            {t('common.delete')}
          </Button>
        )}
        {q.data?.data.kind === 'photo' && (
          <Button component="a" href={q.data.data.url} target="_blank" rel="noopener">
            {t('health.openAlone')}
          </Button>
        )}
        <Button variant="contained" onClick={onClose}>
          {t('common.close')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

// The papers of a child: Aadhaar card, birth certificate, … as photos or PDFs.
export default function StudentDocuments({ studentId, canAdd }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const run = useAction();
  const url = `/students/${studentId}/documents`;
  const q = useGet(url);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState(null);
  const add = useSend(
    ({ type, title, file }) => {
      const body = new FormData();
      body.append('type', type);
      if (type === 'other') body.append('title', title);
      body.append('file', file, file.name || 'photo.jpg');
      return api.post(url, body);
    },
    { invalidate: [url] },
  );
  const remove = useSend((id) => api.delete(`/documents/${id}`), { invalidate: [url] });
  const titleOf = (d) => d.title || t(`documents.types.${d.type}`);
  const askDelete = async (doc) => {
    if (!(await confirm({ title: t('documents.deleteConfirm', { name: titleOf(doc) }), danger: true, confirmLabel: t('common.delete') }))) return;
    setOpen(null);
    run(() => remove.mutateAsync(doc.id));
  };
  return (
    <Section
      title={t('documents.heading')}
      note={t('documents.note')}
      action={
        canAdd && (
          <Button variant="tonal" startIcon={<I.attach />} onClick={() => setAdding(true)}>
            {t('documents.add')}
          </Button>
        )
      }
    >
      <Query q={q}>
        {({ data }) =>
          data.length ? (
            <Rows>
              {data.map((d) => (
                <Row
                  key={d.id}
                  icon={d.kind === 'pdf' ? 'pdf' : 'attach'}
                  title={titleOf(d)}
                  detail={[fmtDate(d.createdAt), d.author, !d.canOpen && t('documents.locked')].filter(Boolean).join(', ')}
                  onClick={d.canOpen ? () => setOpen(d) : undefined}
                  end={
                    // Who added a card that only the office opens can still take a wrong photo back.
                    !d.canOpen && d.canDelete ? (
                      <Button color="error" onClick={() => askDelete(d)}>
                        {t('common.delete')}
                      </Button>
                    ) : undefined
                  }
                />
              ))}
            </Rows>
          ) : (
            <Typography sx={{ color: 'text.secondary', py: 1 }}>{t('documents.none')}</Typography>
          )
        }
      </Query>
      {adding && <AddDialog onSend={(x) => add.mutateAsync(x)} onClose={() => setAdding(false)} />}
      {open && <Paper doc={open} title={titleOf(open)} onDelete={() => askDelete(open)} onClose={() => setOpen(null)} />}
    </Section>
  );
}
