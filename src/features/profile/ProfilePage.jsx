import { Box, Button, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { api } from '../../api/client';
import LanguagePicker from '../../shared/components/LanguagePicker';
import InstallCard from '../../shared/components/InstallCard';
import PhotoPicker from '../../shared/components/PhotoPicker';
import ChangePasswordForm from '../auth/ChangePasswordForm';
import { useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { PageHeader } from '../../shared/components/ui';
import { Row, Rows, Section } from '../../shared/components/register';
import { can } from '../../shared/utils/permissions';
import { useQueueCount } from '../attendance/offlineQueue';
import useTextSize, { setTextSize, TEXT_SIZES } from '../../shared/hooks/useTextSize';
import { useIcons } from '../../theme/LookContext';

export default function ProfilePage() {
  const { t } = useTranslation();
  const I = useIcons();
  const { me, school, logout, switchSchool, applyMe } = useAuth();
  const pending = useQueueCount();
  const textSize = useTextSize();
  const run = useAction();
  const confirm = useConfirm();
  const upload = (file) => {
    const fd = new FormData();
    fd.append('photo', file, 'photo.jpg');
    return run(async () => applyMe((await api.post('/me/photo', fd)).data), t('common.saved'));
  };
  return (
    <Box sx={{ maxWidth: 680, mx: 'auto' }}>
      <PageHeader
        title={me.name}
        tabTitle={t('nav.me')}
        subtitle={[t(`staff.roles.${school?.role}`), school?.name].filter(Boolean).join(', ')}
        lead={<PhotoPicker size={64} url={me.photoUrl} name={me.name} onUpload={upload} />}
      />
      <Typography sx={{ color: 'text.secondary', mb: 2 }}>{[me.phone, me.email].filter(Boolean).join(', ')}</Typography>
      <Stack sx={{ gap: 4 }}>
        <InstallCard />
        <Section title={t('profile.language')}>
          <LanguagePicker />
        </Section>
        <Section title={t('profile.textSize')}>
          <ToggleButtonGroup exclusive fullWidth value={textSize} onChange={(_, v) => v && setTextSize(v)} aria-label={t('profile.textSize')}>
            {Object.keys(TEXT_SIZES).map((k) => (
              <ToggleButton key={k} value={k} sx={{ flexDirection: 'column', gap: 0.5, textTransform: 'none', py: 1 }}>
                {/* A sample letter at that size (scaled from 1rem, so it previews the choice) */}
                <Box component="span" aria-hidden sx={{ fontSize: `${(TEXT_SIZES[k] / 100) * 1.25}rem`, lineHeight: 1, fontWeight: 700 }}>
                  {t('profile.textSample')}
                </Box>
                <Box component="span" sx={{ fontSize: '0.8rem', lineHeight: 1.2 }}>
                  {t(`profile.textSizes.${k}`)}
                </Box>
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Section>
        {can(school?.role, 'school.manage') && (
          <Rows>
            <Row to="/school?tab=look" icon="look" title={t('school.tabs.look')} detail={t('look.profileHint')} />
          </Rows>
        )}
        {me.schools.length > 1 && (
          <TextField select label={t('profile.school')} value={school?.id ?? ''} onChange={(e) => switchSchool(Number(e.target.value))}>
            {me.schools.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name}
              </MenuItem>
            ))}
          </TextField>
        )}
        <Section title={t('auth.changePassword')}>
          <ChangePasswordForm />
        </Section>
        <Section title={t('profile.help')}>
          <Typography sx={{ color: 'text.secondary' }}>{t('profile.helpText')}</Typography>
        </Section>
        <Button
          color="error"
          variant="outlined"
          size="large"
          startIcon={<I.logout />}
          onClick={async () =>
            (await confirm({
              title: t('auth.logoutConfirm'),
              text: pending ? t('auth.logoutPending', { count: pending }) : null,
              danger: Boolean(pending),
              confirmLabel: t('auth.logout'),
            })) && logout()
          }
        >
          {t('auth.logout')}
        </Button>
      </Stack>
    </Box>
  );
}
