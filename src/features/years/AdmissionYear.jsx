import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import Segments from '../../shared/components/Segments';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';

// For which year a child is admitted. There is a choice only while the next year is prepared, and only in the office: in
// spring most parents come to admit a child for June. `year`: the id to send, or undefined for the year on screen.
export function useAdmissionYear() {
  const { role } = useAuth();
  const { current, next, phase, isPast } = useYear();
  const asked = Boolean(next) && !isPast && role !== 'teacher';
  const [chosen, setChosen] = useState(null);
  const year = asked ? (chosen ?? (phase === 'over' ? next.id : current.id)) : undefined;
  return { year: year === current?.id ? undefined : year, choice: asked && { value: year, onChange: setChosen, current, next } };
}

export function AdmissionYear({ choice, onChange }) {
  const { t } = useTranslation();
  if (!choice) return null;
  const { value, current, next } = choice;
  return (
    <Box>
      <Typography component="div" id="admission-year" sx={{ mb: 0.75, fontWeight: 600 }}>
        {t('students.forYear')}
      </Typography>
      <Segments
        kind="choice"
        aria-labelledby="admission-year"
        value={value}
        onChange={(v) => {
          choice.onChange(v);
          onChange?.();
        }}
        items={[
          { value: current.id, label: current.name },
          { value: next.id, label: t('students.yearFrom', { name: next.name, date: dayjs(next.startDate).format('D MMM') }) },
        ]}
      />
    </Box>
  );
}
