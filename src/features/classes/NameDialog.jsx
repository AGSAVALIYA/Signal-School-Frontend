import { useState } from 'react';
import { Box, Button, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AppDialog from '../../shared/components/AppDialog';
import { useNotify } from '../../shared/hooks/useNotify';

// Corrects one name (class level, subject, activity, trust). `onSave(name)` returns a promise.
export default function NameDialog({ title, name, onSave, onClose }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [value, setValue] = useState(name);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const changed = value.trim() !== name;
  const submit = async (e) => {
    e.preventDefault();
    if (!value.trim()) return setError(t('fieldErrors.REQUIRED'));
    setSaving(true);
    try {
      await onSave(value.trim());
      notify.success(t('common.saved'));
      return onClose();
    } catch (err) {
      setSaving(false);
      return err.code === 'DUPLICATE' ? setError(t('classes.nameTaken')) : notify.error(err);
    }
  };
  return (
    <AppDialog onClose={onClose} unsaved={changed} maxWidth="xs" aria-labelledby="name-dialog-title">
      <DialogTitle id="name-dialog-title">{title}</DialogTitle>
      <DialogContent>
        <Box component="form" id="name-dialog" onSubmit={submit} noValidate sx={{ pt: 1 }}>
          <TextField
            autoFocus
            label={t('common.name')}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
            error={Boolean(error)}
            helperText={error}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button type="submit" form="name-dialog" variant="contained" disabled={!changed || saving}>
          {saving ? t('common.saving') : t('common.save')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}
