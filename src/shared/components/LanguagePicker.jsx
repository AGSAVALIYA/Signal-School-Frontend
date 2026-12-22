import { Button, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../i18n';
import { saveLanguage } from '../../api/language';

// Big native-script buttons; saves to the profile when logged in.
export default function LanguagePicker({ size = 'medium' }) {
  const { i18n } = useTranslation();
  const change = (code) => {
    saveLanguage(code);
    i18n.changeLanguage(code);
  };
  return (
    <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
      {LANGUAGES.map((l) => (
        <Button
          key={l.code}
          size={size}
          variant={i18n.language === l.code ? 'contained' : 'outlined'}
          onClick={() => change(l.code)}
          lang={l.code}
          // The phone's own letters: the web fonts for these three names would be 90 KB more before the first login.
          sx={{ px: 1.5, minWidth: 0, fontFamily: 'system-ui, sans-serif' }}
        >
          {l.native}
        </Button>
      ))}
    </Stack>
  );
}
