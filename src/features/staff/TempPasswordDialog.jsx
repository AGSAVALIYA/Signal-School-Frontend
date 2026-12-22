import { useCallback, useState } from 'react';
import { Alert, Button, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AppDialog from '../../shared/components/AppDialog';
import { waNumber } from '../../shared/components/ContactButtons';
import { inviteLink } from '../auth/invite';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useNotify } from '../../shared/hooks/useNotify';
import { useIcons } from '../../theme/LookContext';

// Shown once after creating a user or resetting a password. Nothing but "Done" (or a second question) closes it,
// because the password cannot be shown again.
export default function TempPasswordDialog({ name, phone, email, password, onClose }) {
  const { t } = useTranslation();
  const I = useIcons();
  const notify = useNotify();
  const confirm = useConfirm();
  const [failed, setFailed] = useState(false);
  const login = phone || email;
  const message = t('staff.shareMessage', { name, login, password, url: inviteLink(login, password) });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setFailed(false);
      notify.success(t('staff.copied'));
    } catch {
      setFailed(true);
    }
  };
  const close = useCallback(async () => {
    const ok = await confirm({ title: t('staff.passwordNoted'), text: t('staff.passwordNotedText'), confirmLabel: t('staff.passwordShared') });
    if (ok) onClose();
  }, [confirm, onClose, t]);
  return (
    <AppDialog onClose={close} maxWidth="xs" fullWidth aria-labelledby="temp-password-title">
      <DialogTitle id="temp-password-title">{t('staff.tempPasswordTitle')}</DialogTitle>
      <DialogContent>
        <Stack sx={{ gap: 2 }}>
          <Alert severity="warning">{t('staff.tempPasswordText')}</Alert>
          <Typography variant="h3" component="p">
            {name}
          </Typography>
          <Typography>
            {t('auth.identifier')}: <b style={{ userSelect: 'all', overflowWrap: 'anywhere' }}>{login}</b>
          </Typography>
          <Typography>
            {t('auth.password')}: <b style={{ userSelect: 'all', fontSize: '1.3rem', letterSpacing: 2 }}>{password}</b>
          </Typography>
          {phone && (
            <Button
              variant="contained"
              color="success"
              startIcon={<I.whatsApp />}
              component="a"
              href={`https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t('staff.sendWhatsApp')}
            </Button>
          )}
          <Button variant="outlined" startIcon={<I.copy />} onClick={copy}>
            {t('staff.copyMessage')}
          </Button>
          {failed && (
            <Alert severity="info">
              {t('staff.copyFailed')}
              <Typography sx={{ userSelect: 'all', overflowWrap: 'anywhere', whiteSpace: 'pre-line', mt: 1 }}>{message}</Typography>
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button variant="contained" onClick={onClose}>
          {t('common.done')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}
