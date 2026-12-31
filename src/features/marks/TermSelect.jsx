import { MenuItem, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';

// Which term. `terms`: TERMS to enter marks, RESULT_TERMS (with the whole year) to look at them.
export default function TermSelect({ terms, value, onChange, ...rest }) {
  const { t } = useTranslation();
  return (
    <TextField select label={t('marks.term')} value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {terms.map((x) => (
        <MenuItem key={x} value={x}>
          {t(`marks.terms.${x}`)}
        </MenuItem>
      ))}
    </TextField>
  );
}
