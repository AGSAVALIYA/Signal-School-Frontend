import { useState } from 'react';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { useSession } from '../../api/hooks';
import { Badge } from '../../shared/components/cards';
import LanguagePicker from '../../shared/components/LanguagePicker';
import { MARK, ParentLogo, SchoolLogo } from '../../shared/components/Logo';
import { Shape } from '../../shared/components/Shape';
import useDesktop from '../../shared/hooks/useDesktop';
import { ROUNDED } from '../../theme/theme';
import useShowPassword from '../../shared/hooks/useShowPassword';
import { forgetInvite, getInvite } from './invite';

// Beside the form on a computer: what the app is for, in four pictures on a ring and one sentence.
const SIGNS = [
  { icon: 'attendance', shape: 'cookie', tone: 'primary', left: 21, top: 21 },
  { icon: 'students', shape: 'clover', tone: 'tertiary', left: 79, top: 21 },
  { icon: 'health', shape: 'flower', tone: 'warning', left: 21, top: 79 },
  { icon: 'syllabus', shape: 'sun', tone: 'success', left: 79, top: 79 },
];
const SIZE = 'min(38vw, 62vh)';
function Welcome() {
  const { t } = useTranslation();
  const ring = { gridArea: '1 / 1' };
  return (
    <Box
      sx={{
        m: 2,
        mr: 0,
        p: { md: 4, lg: 5 },
        minHeight: 560,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 3,
        overflow: 'hidden',
        borderRadius: '40px',
        bgcolor: 'primary.light',
        color: 'primary.dark',
      }}
    >
      <Box aria-hidden sx={{ position: 'relative', display: 'grid', placeItems: 'center', alignSelf: 'center', width: SIZE, height: SIZE, my: 'auto' }}>
        <Shape name="cookie" points={240} size={SIZE} className="turn-in" sx={{ ...ring, color: 'primary.main', opacity: 0.16 }} />
        <Shape name="cookie" points={240} size={`calc(${SIZE} * .42)`} className="turn-in" sx={{ ...ring, position: 'relative', color: 'primary.light' }} />
        <Box component="img" src={MARK} alt="" sx={{ ...ring, position: 'relative', width: `calc(${SIZE} * .3)` }} />
        {SIGNS.map(({ icon, shape, tone, left, top }) => (
          <Box key={icon} sx={{ position: 'absolute', left: `${left}%`, top: `${top}%`, transform: 'translate(-50%, -50%)' }}>
            <Badge icon={icon} shape={shape} tone={tone} size="clamp(4.6rem, 8vw, 7.4rem)" />
          </Box>
        ))}
      </Box>
      <Typography
        sx={{ fontFamily: ROUNDED, fontWeight: 800, fontSize: 'clamp(2rem, 3.4vw, 3.2rem)', lineHeight: 1.08, letterSpacing: '-0.02em', textWrap: 'balance' }}
      >
        {t('auth.promise')}
      </Typography>
    </Box>
  );
}

export default function LoginPage() {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const { login } = useAuth();
  const { logoutReason } = useSession();
  const [invite, setInvite] = useState(getInvite);
  const [identifier, setIdentifier] = useState(invite?.login ?? '');
  const [password, setPassword] = useState(invite?.password ?? '');
  const { type, eye } = useShowPassword();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(identifier, password);
      forgetInvite();
    } catch (err) {
      // The password of the message works only until its owner has chosen another one.
      const used = invite && err.code === 'INVALID_CREDENTIALS' && password === invite.password;
      if (used) setPassword('');
      if (used) setInvite(null);
      setError(used ? { ...err, text: 'auth.inviteUsed' } : err);
      setBusy(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100%', display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.05fr) minmax(0, 1fr)' } }}>
      {desktop && <Welcome />}
      <Stack sx={{ gap: 3, width: '100%', maxWidth: 440, placeSelf: 'center', px: 2, py: 4 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <SchoolLogo alt={t('common.appName')} sx={{ height: 116 }} />
          <ParentLogo sx={{ height: 116 }} />
        </Stack>
        <Typography variant="h1">{t('auth.welcome')}</Typography>
        <LanguagePicker />
        <Box component="form" onSubmit={submit} aria-label={t('auth.title')} sx={{ display: 'grid', gap: 2 }}>
          {logoutReason === 'SESSION_EXPIRED' && !error && <Alert severity="info">{t('auth.sessionEnded')}</Alert>}
          {error && <Alert severity="error">{error.text ? t(error.text) : t(`errors.${error.code}`, { defaultValue: t('errors.INTERNAL') })}</Alert>}
          {invite && !error && <Alert severity="info">{t('auth.inviteText')}</Alert>}
          <TextField
            label={t('auth.identifier')}
            helperText={t('auth.identifierHelp')}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username"
            required
            autoFocus={!invite}
            slotProps={{ htmlInput: { autoCapitalize: 'none' } }}
          />
          <TextField
            label={t('auth.password')}
            type={type}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            slotProps={{ input: { endAdornment: eye }, htmlInput: { autoCapitalize: 'none', spellCheck: false } }}
          />
          <Button type="submit" size="large" variant="contained" disabled={busy}>
            {busy ? t('auth.loggingIn') : t('auth.login')}
          </Button>
          <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center' }}>
            {t('auth.forgot')}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}
