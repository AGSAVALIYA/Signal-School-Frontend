import { useState } from 'react';
import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAction } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { StarInput } from './Stars';

// Stars and a remark, saved by themselves: a star with the tap, the remark when the field is left. `path`: where to, `body`: how it is sent there.
// With a `title` it is a line of a list (MonthReview), where a phone shows the field for the remark only when it is wanted.
export default function Judge({ path, value, label, body = (said) => said, title, hint, stars = true, invalidate = ['/teacher-work'] }) {
  const { t } = useTranslation();
  const run = useAction();
  const [rating, setRating] = useState(value.rating);
  const [remark, setRemark] = useState(value.remark ?? '');
  const [kept, setKept] = useState({ rating: value.rating, remark: value.remark ?? '' });
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(!title || !stars || Boolean(value.remark));
  const send = useSend((said) => api.put(path, body(said)), { invalidate });
  const dirty = remark.trim() !== kept.remark;
  useUnsaved(dirty);
  const save = async (count) => {
    const now = { rating: count, remark: remark.trim() };
    if (now.rating === kept.rating && now.remark === kept.remark) return;
    setSaved(false);
    if (await run(() => send.mutateAsync({ rating: now.rating, remark: now.remark || null }))) {
      setKept(now);
      setSaved(true);
    } else setRating(kept.rating);
  };
  const state = (
    <Box role="status" sx={{ color: 'success.main', fontWeight: 600, minHeight: '1.4em' }}>
      {send.isPending ? t('common.saving') : saved && !dirty ? t('common.saved') : ''}
    </Box>
  );
  return (
    <Stack sx={title ? { gap: 1, py: 2 } : { gap: 1, bgcolor: 'background.default', borderRadius: '18px', p: 1.75 }}>
      {title && (
        <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1.5 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography component="h3" sx={{ fontWeight: 700, fontSize: '1.1rem', lineHeight: 1.35 }}>
              {title}
            </Typography>
            {hint && <Typography sx={{ color: 'text.secondary' }}>{hint}</Typography>}
          </Box>
          <Stack sx={{ alignItems: 'flex-end', flexShrink: 0 }}>
            {!open && (
              <Button onClick={() => setOpen(true)} aria-label={`${t('work.remark')}: ${label}`} sx={{ display: { sm: 'none' }, my: -1, mr: -1.5 }}>
                {t('work.remark')}
              </Button>
            )}
            {state}
          </Stack>
        </Stack>
      )}
      {stars && (
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
          <StarInput
            label={label}
            value={rating}
            onChange={(v) => {
              setRating(v);
              save(v);
            }}
          />
          {!title && state}
        </Stack>
      )}
      <TextField
        value={remark}
        onChange={(e) => setRemark(e.target.value)}
        onBlur={() => save(rating)}
        placeholder={t('work.remarkPlaceholder')}
        multiline
        minRows={1}
        slotProps={{ htmlInput: { 'aria-label': `${t('work.remark')}: ${label}`, maxLength: 2000 } }}
        sx={{ display: { xs: open ? 'flex' : 'none', sm: 'flex' }, '& .MuiInputBase-root': { bgcolor: title ? 'background.default' : 'background.paper' } }}
      />
    </Stack>
  );
}
