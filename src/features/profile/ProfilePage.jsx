import { Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { api } from '../../api/client';
import LanguagePicker from '../../shared/components/LanguagePicker';
import { ParentLogo } from '../../shared/components/Logo';
import InstallCard from '../../shared/components/InstallCard';
import Segments from '../../shared/components/Segments';
import PhotoPicker from '../../shared/components/PhotoPicker';
import ChangePasswordForm from '../auth/ChangePasswordForm';
import { useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { PageHeader } from '../../shared/components/ui';
import { Row, Rows, Section } from '../../shared/components/pieces';
import { can, roleName, roleOf } from '../../shared/utils/permissions';
import { useQueueCount } from '../attendance/offlineQueue';
import useTextSize, { setTextSize, TEXT_SIZES } from '../../shared/hooks/useTextSize';
import { I } from '../../theme/icons';

export default function ProfilePage() {
  const { t } = useTranslation();
  const { me, school, access, logout, switchSchool, applyMe } = useAuth();
  const navigate = useNavigate();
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
        subtitle={[roleName(t, school), school?.name].filter(Boolean).join(', ')}
        lead={
          <div data-find="my-photo">
            <PhotoPicker size={64} url={me.photoUrl} name={me.name} onUpload={upload} />
          </div>
        }
      />
      <Typography sx={{ color: 'text.secondary', mb: 2 }}>{[me.phone, me.email, me.username].filter(Boolean).join(', ')}</Typography>
      <Stack sx={{ gap: 4 }}>
        <Box data-find="install" sx={{ '&:empty': { display: 'none' } }}>
          <InstallCard />
        </Box>
        {can(access, 'syllabus.complete') && roleOf(access) === 'teacher' && (
          <Rows>
            <Row to="/my-work" icon="photo" title={t('work.mine')} detail={t('work.mineHint')} />
          </Rows>
        )}
        <Section title={t('profile.language')}>
          <div data-find="language">
            <LanguagePicker />
          </div>
        </Section>
        <Section title={t('profile.textSize')}>
          <Segments
            data-find="text-size"
            kind="choice"
            aria-label={t('profile.textSize')}
            value={textSize}
            onChange={setTextSize}
            items={Object.entries(TEXT_SIZES).map(([value, percent]) => ({
              value,
              label: t(`profile.textSizes.${value}`),
              // A letter at that size (from 1rem, so it shows the choice)
              sample: (
                <Box component="span" aria-hidden sx={{ fontSize: `${(percent / 100) * 1.3}rem`, lineHeight: 1, fontWeight: 700 }}>
                  {t('profile.textSample')}
                </Box>
              ),
            }))}
            sx={{ '& button': { flexDirection: 'column', minHeight: 68, whiteSpace: 'normal', flex: '1 1 0' } }}
          />
        </Section>
        <Rows>
          <Row to="/me/look" icon="look" title={t('look.mine')} detail={t('look.mineHint')} />
        </Rows>
        {me.schools.length > 1 && (
          <TextField
            data-find="switch-school"
            select
            label={t('profile.school')}
            value={school?.id ?? ''}
            onChange={(e) => switchSchool(Number(e.target.value))}
          >
            {me.schools.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name}
              </MenuItem>
            ))}
          </TextField>
        )}
        <Section title={t('auth.changePassword')}>
          <div data-find="password">
            <ChangePasswordForm />
          </div>
        </Section>
        <Section title={t('profile.help')}>
          <Typography data-find="help" sx={{ color: 'text.secondary' }}>
            {t('profile.helpText')}
          </Typography>
        </Section>
        <Button
          data-find="logout"
          color="error"
          variant="tonal"
          size="large"
          startIcon={<I.logout />}
          onClick={async () => {
            const ok = await confirm({
              title: t('auth.logoutConfirm'),
              text: pending ? t('auth.logoutPending', { count: pending }) : null,
              danger: Boolean(pending),
              confirmLabel: t('auth.logout'),
            });
            if (!ok) return;
            logout();
            navigate('/', { replace: true }); // the next person starts on their first screen, not here
          }}
        >
          {t('auth.logout')}
        </Button>
        <ParentLogo sx={{ height: 104, alignSelf: 'center', mt: 1 }} />
      </Stack>
    </Box>
  );
}
