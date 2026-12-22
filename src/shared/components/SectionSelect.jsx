import { MenuItem, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';

export const useSections = () => {
  const q = useGet('/sections', undefined, { staleTime: 60000 });
  return { ...q, sections: q.data?.data ?? [] };
};

export default function SectionSelect({ value, onChange, label, allowAll, filter, ...rest }) {
  const { t } = useTranslation();
  const { sections: all } = useSections();
  const sections = filter ? all.filter(filter) : all;
  return (
    <TextField
      select
      label={label || t('students.fields.class')}
      // A class of another year (or one still loading) is not in the list.
      value={sections.some((s) => s.id === value) ? value : ''}
      onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      {...(allowAll && { slotProps: { select: { displayEmpty: true }, inputLabel: { shrink: true } } })}
      {...rest}
    >
      {allowAll && <MenuItem value="">{t('attendance.allClasses')}</MenuItem>}
      {sections.map((s) => (
        <MenuItem key={s.id} value={s.id}>
          {s.name}
        </MenuItem>
      ))}
    </TextField>
  );
}
