import { useState } from 'react';
import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../i18n';
import { useNotify } from '../hooks/useNotify';
import { I } from '../../theme/icons';
import { othersThan } from '../utils/otherNames';

// A name (of a role, of a child) in the other languages, behind one button. Opening it fills the empty boxes with suggestions, which somebody reads
// and corrects: nothing is saved before Save. `suggest(name, language)`
// answers { mr: '…', … }; `onChange(names)` gets a function, as an answer can come after more was typed.
export default function OtherLanguages({ name, names, suggest, max = 60, onChange }) {
  const { t, i18n } = useTranslation();
  const notify = useNotify();
  const [open, setOpen] = useState(Object.values(names).some(Boolean));
  const [busy, setBusy] = useState(false);
  const [filled, setFilled] = useState(false);
  const others = othersThan(name, i18n.language);
  const fill = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const data = await suggest(name.trim(), i18n.language);
      const missing = others.filter((l) => !names[l]);
      onChange((now) => ({ ...now, ...Object.fromEntries(missing.filter((l) => data[l] && !now[l]).map((l) => [l, data[l]])) }));
      setFilled(missing.some((l) => data[l]));
      if (missing.some((l) => !data[l])) notify.info(t('roles.noTranslation'));
    } catch (err) {
      notify.error(err);
    } finally {
      setBusy(false);
    }
  };
  if (!open)
    return (
      <Button
        startIcon={<I.language />}
        onClick={() => {
          setOpen(true);
          fill();
        }}
        sx={{ justifySelf: 'start', alignSelf: 'flex-start' }}
      >
        {t('roles.otherLanguages')}
      </Button>
    );
  return (
    <Box role="group" aria-label={t('roles.otherLanguages')} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
      {others.map((l) => (
        <TextField
          key={l}
          label={LANGUAGES.find((x) => x.code === l).native}
          value={names[l] ?? ''}
          onChange={(e) => onChange((now) => ({ ...now, [l]: e.target.value }))}
          slotProps={{ htmlInput: { maxLength: max, lang: l } }}
        />
      ))}
      <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button variant="tonal" startIcon={<I.language />} disabled={busy || !name.trim() || others.every((l) => names[l])} onClick={fill}>
          {busy ? t('common.loading') : t('roles.fillNames')}
        </Button>
        <Typography role="status" sx={{ color: 'text.secondary', flex: '1 1 200px' }}>
          {t(filled ? 'roles.checkNames' : 'roles.namesHint')}
        </Typography>
      </Stack>
    </Box>
  );
}
