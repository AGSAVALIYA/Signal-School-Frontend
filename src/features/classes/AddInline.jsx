import { useRef, useState } from 'react';
import { Button, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useNotify } from '../../shared/hooks/useNotify';
import { BESIDE } from '../../shared/components/fields';
import { I } from '../../theme/icons';

// One box and an Add button. `onAdd(name)` returns a promise; what was typed stays until it is saved, and a problem is
// explained under the box. `check()` may return a message about something else that is missing (e.g. no class level).
// `children` stand before the box, `more` after it.
export default function AddInline({ label, placeholder, helperText, onAdd, check, suggestion = '', children, more }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [typed, setTyped] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const value = typed ?? suggestion;
  const form = useRef(null);
  const submit = async (e) => {
    e.preventDefault();
    if (check?.()) return;
    if (!value.trim()) {
      setError(t('classes.typeName'));
      return;
    }
    setSaving(true);
    try {
      await onAdd(value.trim());
      setTyped(null);
      // The list above has grown by one: the box for the next one stays in sight.
      setTimeout(() => form.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);
    } catch (err) {
      if (err.code === 'DUPLICATE') setError(t('classes.nameTaken'));
      else notify.error(err);
    }
    setSaving(false);
  };
  return (
    <Stack ref={form} component="form" direction="row" onSubmit={submit} noValidate sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      {children}
      <TextField
        size="small"
        label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          setTyped(e.target.value);
          setError(null);
        }}
        error={Boolean(error)}
        helperText={error || helperText}
        sx={{ flex: '1 1 160px' }}
      />
      {more}
      <Button type="submit" variant="tonal" startIcon={<I.add />} disabled={saving} sx={BESIDE}>
        {saving ? t('common.saving') : t('common.add')}
      </Button>
    </Stack>
  );
}
