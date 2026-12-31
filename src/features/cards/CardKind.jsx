import { useTranslation } from 'react-i18next';
import Segments from '../../shared/components/Segments';

export const kindOf = (params) => (['marks', 'final'].includes(params.get('kind')) ? params.get('kind') : 'school');

// A class with the school's own card has three to print: that one, the final report with the whole year on it, and the usual one with the marks.
export default function CardKind({ value, onChange }) {
  const { t } = useTranslation();
  return (
    <Segments
      aria-label={t('marks.reportCard')}
      items={[
        { value: 'school', label: t('cards.ofSchool') },
        { value: 'final', label: t('cards.final') },
        { value: 'marks', label: t('cards.ofMarks') },
      ]}
      value={value}
      onChange={onChange}
      sx={{ mb: 2 }}
    />
  );
}
