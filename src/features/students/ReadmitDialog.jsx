import { useState } from 'react';
import { Button, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AppDialog from '../../shared/components/AppDialog';
import { AdmissionYear, useAdmissionYear } from '../years/AdmissionYear';
import SectionSelect, { useSections } from '../../shared/components/SectionSelect';

// A child who left (or finished school) comes back: only the class is asked, the old record goes on.
export default function ReadmitDialog({ name, sectionId, onSubmit, onClose }) {
  const { t } = useTranslation();
  const { year, choice } = useAdmissionYear();
  const { sections } = useSections(year);
  const [chosen, setChosen] = useState(sectionId ?? null);
  const [busy, setBusy] = useState(false);
  const section = sections.find((s) => s.id === chosen);
  const submit = async () => {
    setBusy(true);
    const ok = await onSubmit(section, year);
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <AppDialog onClose={onClose} aria-labelledby="readmit-title">
      <DialogTitle id="readmit-title">{t('students.readmitTitle', { name })}</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2, pt: 1 }}>
          <Typography sx={{ color: 'text.secondary' }}>{t('students.readmitText')}</Typography>
          <AdmissionYear choice={choice} onChange={() => setChosen(null)} />
          <SectionSelect value={chosen} onChange={setChosen} year={year} />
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
