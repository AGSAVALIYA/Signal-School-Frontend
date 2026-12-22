import { useState } from 'react';
import { Button, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AppDialog from '../../shared/components/AppDialog';
import SectionSelect, { useSections } from '../../shared/components/SectionSelect';

// A child who left (or finished school) comes back: only the class is asked, the old record goes on.
export default function ReadmitDialog({ name, sectionId, onSubmit, onClose }) {
  const { t } = useTranslation();
  const { sections } = useSections();
  const [chosen, setChosen] = useState(sectionId ?? null);
  const [busy, setBusy] = useState(false);
  const section = sections.find((s) => s.id === chosen);
  const submit = async () => {
    setBusy(true);
    const ok = await onSubmit(section);
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <AppDialog onClose={onClose} aria-labelledby="readmit-title">
      <DialogTitle id="readmit-title">{t('students.readmitTitle', { name })}</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2, pt: 1 }}>
          <Typography sx={{ color: 'text.secondary' }}>{t('students.readmitText')}</Typography>
          <SectionSelect value={chosen} onChange={setChosen} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2, gap: 1, flexWrap: 'wrap' }}>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="contained" onClick={submit} disabled={!section || busy}>
          {busy ? t('common.saving') : t('students.readmit')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}
