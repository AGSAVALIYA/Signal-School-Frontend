import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { session } from '../../api/session';
import { Field, applyServerErrors } from '../../shared/components/fields';
import { useNotify } from '../../shared/hooks/useNotify';
import useShowPassword from '../../shared/hooks/useShowPassword';
import { useAuth } from '../../app/AuthContext';

const schema = (first) =>
  z
    .object({ currentPassword: first ? z.string() : z.string().min(1, 'REQUIRED'), newPassword: z.string().min(8, 'MIN_8'), confirm: z.string() })
    .refine((v) => first || v.newPassword === v.confirm, { path: ['confirm'], message: 'PASSWORD_MISMATCH' });

// `first`: the user just logged in with a temporary password, so it is not asked for again. The new one is typed once, in
// plain sight: easier than typing it twice blindly, on a phone that nobody else is looking at.
export default function ChangePasswordForm({ first = false, onDone }) {
  const { t, i18n } = useTranslation();
  const notify = useNotify();
  const { type, eye } = useShowPassword(first); // one eye shows all of them, so the two new ones can be compared
  const secret = { type, slotProps: { input: { endAdornment: eye }, htmlInput: { autoCapitalize: 'none', spellCheck: false } } };
  const { me, applyMe } = useAuth();
  const { control, handleSubmit, reset, setError, formState } = useForm({
    resolver: zodResolver(schema(first)),
    defaultValues: { currentPassword: '', newPassword: '', confirm: '' },
  });
  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      const { data } = await api.post('/me/password', { currentPassword: first ? undefined : currentPassword, newPassword });
      session.set({ accessToken: data.accessToken, refreshToken: data.refreshToken });
      reset();
      applyMe({ ...me, mustChangePassword: false, preferredLanguage: i18n.language }); // it may have changed since `me` was loaded
      notify.success(t('auth.passwordChanged'));
      onDone?.();
    } catch (err) {
      applyServerErrors(err, setError);
      notify.error(err);
    }
  });
  return (
    <Stack component="form" onSubmit={submit} sx={{ gap: 2 }}>
      {!first && <Field {...secret} control={control} name="currentPassword" label={t('auth.currentPassword')} autoComplete="current-password" />}
      <Field
        {...secret}
        control={control}
        name="newPassword"
        label={t('auth.newPassword')}
        helperText={t('auth.newPasswordHelp')}
        autoComplete="new-password"
      />
      {!first && <Field {...secret} control={control} name="confirm" label={t('auth.confirmPassword')} autoComplete="new-password" />}
      <Button type="submit" variant="contained" size="large" disabled={formState.isSubmitting}>
        {t(first ? 'auth.setPassword' : 'auth.changePassword')}
      </Button>
    </Stack>
  );
}
