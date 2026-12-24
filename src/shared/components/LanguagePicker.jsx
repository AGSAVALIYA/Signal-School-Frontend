import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../i18n';
import { saveLanguage } from '../../api/language';
import Segments from './Segments';

// The languages in their own letters, side by side; saves to the profile when logged in.
export default function LanguagePicker() {
  const { t, i18n } = useTranslation();
  const change = (code) => {
    saveLanguage(code);
    i18n.changeLanguage(code);
  };
  return (
    <Segments
      kind="choice"
      again // the marked one is only the phone's language until somebody taps it
      aria-label={t('lang.choose')}
      value={i18n.language}
      onChange={change}
      items={LANGUAGES.map((l) => ({ value: l.code, label: l.native, lang: l.code }))}
      // The phone's own letters: the web fonts for these names would be 90 KB more before the first login.
      sx={{ '& button': { px: 1, fontFamily: 'system-ui, sans-serif' } }}
    />
  );
}
