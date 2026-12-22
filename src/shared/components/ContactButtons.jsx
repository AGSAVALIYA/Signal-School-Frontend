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

// The texts of a guardian's language, which may not be the one on screen: loaded first (English until then).
function useTextsOf(language, wanted) {
  const lng = language || i18n.language;
  const [, setLoaded] = useState(null);
  useEffect(() => {
    if (wanted)
      loadLanguage(lng).then(
        () => setLoaded(lng),
        () => {},
      );
  }, [lng, wanted]);
  return i18n.getFixedT(lng);
}
const chatLink = (phone, text) => ({
  component: 'a',
  href: `https://wa.me/${waNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`,
  target: '_blank',
  rel: 'noopener noreferrer',
});

// One button that opens WhatsApp with a message already written. write(t, language) → text, in the guardian's language.
export function WhatsAppButton({ phone, language, write, children }) {
  const I = useIcons();
  const t = useTextsOf(language, Boolean(phone));
  if (!phone) return null;
  return (
    <Button
      {...chatLink(phone, write(t, language || i18n.language))}
      variant="outlined"
      startIcon={<I.whatsApp />}
      sx={{ color: WHATSAPP, borderColor: WHATSAPP }}
    >
      {children}
    </Button>
  );
}

// Call and WhatsApp. `message` is a translation key, written in the guardian's language when known. In a list two small
// round buttons; `big` (a child's page): two wide ones that say whom they call ("Call father").
export default function ContactButtons({ phone, language, message, params, big, relation }) {
  const { t } = useTranslation();
  const I = useIcons();
  const theirs = useTextsOf(language, Boolean(message && phone));
  if (!phone) return null;
  const call = { component: 'a', href: `tel:${phone}`, 'aria-label': `${t('contact.call')} ${phone}` };
  const chat = { ...chatLink(phone, message && theirs(message, params)), 'aria-label': `${t('contact.whatsapp')} ${phone}` };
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
        <Button {...call} aria-label={undefined} variant="contained" startIcon={<I.call />}>
          {known ? t(`contact.callRelation.${relation}`) : t('contact.callFamily')}
        </Button>
        <Button {...chat} aria-label={undefined} variant="outlined" startIcon={<I.whatsApp />} sx={{ color: WHATSAPP, borderColor: WHATSAPP }}>
          {t('contact.whatsapp')}
        </Button>
      </Stack>
    );
  }
  return (
    <Stack direction="row" sx={{ gap: 0.5 }}>
      <Tooltip title={t('contact.call')}>
        <IconButton {...call} color="primary">
          <I.call />
        </IconButton>
      </Tooltip>
      <Tooltip title={t('contact.whatsapp')}>
        <IconButton {...chat} sx={{ color: WHATSAPP }}>
          <I.whatsApp />
        </IconButton>
      </Tooltip>
    </Stack>
  );
}
