import { Button, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { EmptyState, Query } from '../../shared/components/ui';
import { Section } from '../../shared/components/register';
import YearResults from './YearResults';

// The other years at this school with class, attendance and results; each can be opened from here. The open year stands
// under Studies.
export default function HistoryTab({ id, onOpenYear }) {
  const { t } = useTranslation();
  const q = useGet(`/students/${id}/history`);
  const { selected } = useYear();
  return (
    <Query q={q}>
      {({ data }) => {
        const others = data.filter((h) => h.academicYearId !== selected?.id);
        if (!others.length) return <EmptyState icon="years" title={t('students.noOtherYears')} />;
        return (
          <Stack sx={{ gap: 3 }}>
            {others.map((h) => (
              <Section
                key={h.enrollmentId}
                title={`${h.yearName}, ${h.sectionName}`}
                note={t(`students.enrollmentStatus.${h.status}`)}
                action={
                  <Button variant="outlined" onClick={() => onOpenYear(h.academicYearId)}>
                    {t('students.viewYear')}
                  </Button>
                }
              >
                <YearResults year={h} />
              </Section>
            ))}
          </Stack>
        );
      }}
    </Query>
  );
}
