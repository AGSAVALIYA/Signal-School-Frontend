import { TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';

// Name, first and last day of an academic year. `problems` come from yearProblems().
export default function YearFields({ form, setForm, problems }) {
  const { t } = useTranslation();
  const field = (k) => ({
    value: form[k],
    onChange: (e) => setForm({ ...form, [k]: e.target.value }),
    error: Boolean(problems[k]),
    helperText: problems[k] ? t(problems[k].key, problems[k].params) : undefined,
  });
  const date = { type: 'date', slotProps: { inputLabel: { shrink: true } } };
  return (
    <>
      <TextField label={t('years.name')} placeholder="2026-27" {...field('name')} />
      <TextField label={t('years.start')} {...date} {...field('startDate')} />
      <TextField label={t('years.end')} {...date} {...field('endDate')} />
    </>
  );
}
