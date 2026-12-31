import { useState } from 'react';
import { Box, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAction } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { StarInput } from './Stars';

// Stars and a remark, saved by themselves: a star with the tap, the remark when the field is left. `path`: where to.
export default function Judge({ path, value, label, invalidate = ['/teacher-work'] }) {
  const { t } = useTranslation();
  const run = useAction();
  const [rating, setRating] = useState(value.rating);
  const [remark, setRemark] = useState(value.remark ?? '');
  const [kept, setKept] = useState({ rating: value.rating, remark: value.remark ?? '' });
  const [saved, setSaved] = useState(false);
  const send = useSend((body) => api.put(path, body), { invalidate });
  const dirty = remark.trim() !== kept.remark;
  useUnsaved(dirty);
  const save = async (stars) => {
    const now = { rating: stars, remark: remark.trim() };
    if (now.rating === kept.rating && now.remark === kept.remark) return;
    setSaved(false);
    if (await run(() => send.mutateAsync({ rating: now.rating, remark: now.remark || null }))) {
      setKept(now);
      setSaved(true);
    } else setRating(kept.rating);
  };
  return (
    <Stack sx={{ gap: 1, bgcolor: 'background.default', borderRadius: '18px', p: 1.75 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
        <StarInput
          label={label}
          value={rating}
          onChange={(v) => {
            setRating(v);
            save(v);
          }}
        />
        <Box role="status" sx={{ color: 'success.main', fontWeight: 600, minHeight: '1.4em' }}>
          {send.isPending ? t('common.saving') : saved && !dirty ? t('common.saved') : ''}
        </Box>
      </Stack>
      <TextField
        value={remark}
        onChange={(e) => setRemark(e.target.value)}
        onBlur={() => save(rating)}
        placeholder={t('work.remarkPlaceholder')}
        multiline
        minRows={1}
        slotProps={{ htmlInput: { 'aria-label': `${t('work.remark')}: ${label}`, maxLength: 2000 } }}
        sx={{ '& .MuiInputBase-root': { bgcolor: 'background.paper' } }}
      />
    </Stack>
  );
}
