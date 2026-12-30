import { useState } from 'react';
import { Avatar, Box, Button, Checkbox, FormControlLabel, FormGroup, Grid, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { PhotoInput } from '../../shared/components/PhotoPicker';
import { LANGUAGES } from '../../i18n';
import { useAction } from '../../shared/hooks/useNotify';
import useDraft from '../../shared/hooks/useDraft';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { typedNumber } from '../../shared/utils/number';
import { I } from '../../theme/icons';

const DAYS = [1, 2, 3, 4, 5, 6, 0]; // a school week starts on Monday
const PHONE = /^(?!1\d{9}$)\+?[\d\s-]{8,16}$/; // as on the server
const toForm = (s) => ({
  name: s.name,
  location: s.location ?? '',
  address: s.address ?? '',
  contactNumber: s.contactNumber ?? '',
  udiseCode: s.udiseCode ?? '',
  defaultLanguage: s.defaultLanguage ?? 'en',
  grPrefix: s.grPrefix ?? '',
  attendanceEditDays: String(s.attendanceEditDays ?? ''),
  weeklyOffs: s.weeklyOffs ?? [],
});

export default function SchoolForm({ school }) {
  const { t } = useTranslation();
  const run = useAction();
  const { refreshMe } = useAuth();
  const [form, setForm, { touched, commit }] = useDraft(school, toForm);
  const [tried, setTried] = useState(false);
  useUnsaved(touched);
  // Weekly holidays and the number of open days decide what the attendance screens show.
  const save = useSend((body) => api.patch('/school', body), { invalidate: ['/school', '/organization', '/today', '/attendance', '/dashboard'] });
  const logo = useSend(
    (file) => {
      const fd = new FormData();
      fd.append('logo', file, 'logo.jpg');
      return api.post('/school/logo', fd);
    },
    { invalidate: ['/school'] },
  );
  const days = typedNumber(form.attendanceEditDays);
  const errors = {
    name: form.name.trim() ? null : t('school.required'),
    contactNumber: !form.contactNumber.trim() || PHONE.test(form.contactNumber.trim()) ? null : t('fieldErrors.PHONE'),
    udiseCode: !form.udiseCode.trim() || /^\d{11}$/.test(form.udiseCode.trim()) ? null : t('school.udiseDigits'),
    weeklyOffs: form.weeklyOffs.length < 7 ? null : t('school.oneSchoolDay'),
    attendanceEditDays: Number.isInteger(days) && days >= 0 && days <= 60 ? null : t('school.editDaysRange'),
  };
  const f = (k, label, { helperText, ...props } = {}) => (
    <TextField
      data-find={k}
      label={label}
      value={form[k]}
      onChange={(e) => setForm({ ...form, [k]: e.target.value })}
      error={tried && Boolean(errors[k])}
      helperText={(tried && errors[k]) || helperText}
      {...props}
    />
  );
  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const saved = await run(() => save.mutateAsync({ ...form, name: form.name.trim(), attendanceEditDays: days }), t('common.saved'));
    if (!saved) return;
    const next = toForm(saved.data);
    setForm(next);
    commit(next);
    setTried(false);
    refreshMe(); // the school's name in the bar at the top
  };
  return (
    <Box component="form" onSubmit={submit} noValidate sx={{ display: 'grid', gap: 2.5, maxWidth: 820 }}>
      <Stack data-find="logo" direction="row" sx={{ gap: 2, alignItems: 'center' }}>
        <Avatar src={school.logoUrl || undefined} alt="" variant="rounded" sx={{ width: 72, height: 72 }}>
          <I.classes fontSize="large" />
        </Avatar>
        <PhotoInput onFile={async (file) => (await run(() => logo.mutateAsync(file), t('common.saved'))) && refreshMe()}>
          {(open) => (
            <Button onClick={open} disabled={logo.isPending} variant="tonal">
              {logo.isPending ? t('common.saving') : t('school.uploadLogo')}
            </Button>
          )}
        </PhotoInput>
      </Stack>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>{f('name', t('school.name'))}</Grid>
        <Grid size={{ xs: 12, sm: 6 }}>{f('location', t('school.location'))}</Grid>
        <Grid size={{ xs: 12 }}>{f('address', t('school.address'))}</Grid>
        <Grid size={{ xs: 12, sm: 6 }}>{f('contactNumber', t('school.contactNumber'), { type: 'tel' })}</Grid>
        <Grid size={{ xs: 12, sm: 6 }}>{f('udiseCode', t('school.udiseCode'), { slotProps: { htmlInput: { inputMode: 'numeric' } } })}</Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          {f('defaultLanguage', t('school.defaultLanguage'), {
            select: true,
            children: LANGUAGES.map((l) => (
              <MenuItem key={l.code} value={l.code}>
                {l.native}
              </MenuItem>
            )),
          })}
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          {f('grPrefix', t('school.grPrefix'), {
            helperText: t('school.grPrefixHelp', { example: `${form.grPrefix}${school.nextGrNumber}` }),
            slotProps: { htmlInput: { maxLength: 20 } },
          })}
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          {f('attendanceEditDays', t('school.editDays'), {
            helperText: t('school.editDaysHelp'),
            slotProps: { htmlInput: { inputMode: 'numeric' } },
          })}
        </Grid>
      </Grid>
      <Box role="group" aria-labelledby="weekly-offs" data-find="weekly-offs">
        <Typography id="weekly-offs" sx={{ fontWeight: 600 }}>
          {t('school.weeklyOffs')}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('school.weeklyOffsHelp')}
        </Typography>
        {errors.weeklyOffs && (
          <Typography role="alert" sx={{ color: 'error.main', fontWeight: 600 }}>
            {errors.weeklyOffs}
          </Typography>
        )}
        <FormGroup row>
          {DAYS.map((d) => (
            <FormControlLabel
              key={d}
              control={
                <Checkbox
                  checked={form.weeklyOffs.includes(d)}
                  onChange={(e) => setForm({ ...form, weeklyOffs: e.target.checked ? [...form.weeklyOffs, d].sort() : form.weeklyOffs.filter((x) => x !== d) })}
                />
              }
              label={t(`days.${d}`)}
            />
          ))}
        </FormGroup>
      </Box>
      <Button type="submit" variant="contained" disabled={!touched || save.isPending} sx={{ justifySelf: 'start', minWidth: 140 }}>
        {save.isPending ? t('common.saving') : t('common.save')}
      </Button>
    </Box>
  );
}
