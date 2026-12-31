import { useState } from 'react';
import { Button, DialogActions, DialogContent, DialogTitle, FormControl, FormControlLabel, FormLabel, Radio, RadioGroup, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useSend } from '../../api/hooks';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { useAction, useNotify } from '../../shared/hooks/useNotify';

const WAYS = {
  rest: { anew: false },
  name: { anew: true, order: 'name' },
  girls: { anew: true, order: 'girls' },
  boys: { anew: true, order: 'boys' },
};

// Roll numbers for a whole class in one go: for the children who have none, or for everybody anew.
export default function RollNumbersDialog({ section, onClose }) {
  const { t } = useTranslation();
  const run = useAction();
  const notify = useNotify();
  const [way, setWay] = useState('rest');
  const give = useSend((body) => api.post(`/sections/${section.id}/roll-numbers`, body), {
    invalidate: ['/students', '/attendance', '/marks', '/results', '/report-cards'],
  });
  const save = async () => {
    const answer = await run(() => give.mutateAsync(WAYS[way]));
    if (!answer) return;
    const { count } = answer.data;
    notify.success(count ? t('rolls.done', { count }) : t('rolls.nobody'));
    onClose();
  };
  return (
    <AppDialog onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="rolls-title">
      <DialogTitle id="rolls-title">{t('rolls.title', { name: section.name })}</DialogTitle>
      <DialogContent>
        <FormControl>
          <FormLabel id="rolls-who" className="spoken">
            {t('rolls.who')}
          </FormLabel>
          <RadioGroup aria-labelledby="rolls-who" value={way} onChange={(e) => setWay(e.target.value)}>
            {Object.keys(WAYS).map((k) => (
              <FormControlLabel key={k} value={k} control={<Radio />} label={t(`rolls.ways.${k}`)} />
            ))}
          </RadioGroup>
        </FormControl>
        <Typography sx={{ mt: 1.5, color: 'text.secondary' }}>{t(way === 'rest' ? 'rolls.restText' : 'rolls.anewText')}</Typography>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <DialogCancel />
        <Button variant="contained" disabled={give.isPending} onClick={save}>
          {give.isPending ? t('common.saving') : t('rolls.give')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}
