import { useEffect, useState } from 'react';
import { Button, IconButton, Stack, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import i18n, { loadLanguage } from '../../i18n';
import { useIcons } from '../../theme/LookContext';

// WhatsApp needs the country code; Indian 10-digit mobile numbers get +91.
export const waNumber = (phone = '') => {
  const digits = (phone || '').replace(/\D/g, '').replace(/^0+/, '');
  return digits.length === 10 ? `91${digits}` : digits;
};
const WHATSAPP = '#0E6B30'; // WhatsApp's green, dark enough to read as text

// Call and WhatsApp. `message` is a translation key, written in the guardian's language when known. In a list two small
// round buttons; `big` (a child's page): two wide ones that say whom they call ("Call father").
export default function ContactButtons({ phone, language, message, params, big, relation }) {
  const { t } = useTranslation();
  const I = useIcons();
  const lng = language || i18n.language;
  // The guardian's language may not be the one on screen: load its texts first (English until then).
  const [, setLoaded] = useState(null);
  useEffect(() => {
    if (message && phone)
      loadLanguage(lng).then(
        () => setLoaded(lng),
        () => {},
      );
  }, [lng, message, phone]);
  if (!phone) return null;
  const text = message ? i18n.getFixedT(lng)(message, params) : '';
  const call = { href: `tel:${phone}`, 'aria-label': `${t('contact.call')} ${phone}` };
  const chat = {
    href: `https://wa.me/${waNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`,
    target: '_blank',
    rel: 'noopener noreferrer',
    'aria-label': `${t('contact.whatsapp')} ${phone}`,
  };
  if (big) {
    const known = relation && relation !== 'other';
    return (
      <Stack
        direction="row"
        sx={{
          gap: 1.25,
          flexWrap: 'wrap',
          '& > *': { flex: '1 1 auto', minHeight: 50, px: 1.25, whiteSpace: 'nowrap', fontSize: { xs: '0.95rem', sm: '1rem' } },
        }}
      >
        <Button component="a" {...call} aria-label={undefined} variant="contained" startIcon={<I.call />}>
          {known ? t(`contact.callRelation.${relation}`) : t('contact.callFamily')}
        </Button>
        <Button component="a" {...chat} aria-label={undefined} variant="outlined" startIcon={<I.whatsApp />} sx={{ color: WHATSAPP, borderColor: WHATSAPP }}>
          {t('contact.whatsapp')}
        </Button>
      </Stack>
    );
  }
  return (
    <Stack direction="row" sx={{ gap: 0.5 }}>
      <Tooltip title={t('contact.call')}>
        <IconButton component="a" {...call} color="primary">
          <I.call />
        </IconButton>
      </Tooltip>
      <Tooltip title={t('contact.whatsapp')}>
        <IconButton component="a" {...chat} sx={{ color: WHATSAPP }}>
          <I.whatsApp />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}
