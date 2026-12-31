import { MenuItem, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';

// The classes of the year on screen, or of `year`.
export const useSections = (year) => {
  const q = useGet('/sections', undefined, { staleTime: 60000, year });
  return { ...q, sections: q.data?.data ?? [] };
};

export default function SectionSelect({ value, onChange, label, allowAll, allLabel, filter, year, ...rest }) {
  const { t } = useTranslation();
  const { sections: all } = useSections(year);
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
      {allowAll && <MenuItem value="">{allLabel || t('attendance.allClasses')}</MenuItem>}
      {sections.map((s) => (
        <MenuItem key={s.id} value={s.id}>
          {s.name}
        </MenuItem>
      ))}
    </TextField>
  );
}
