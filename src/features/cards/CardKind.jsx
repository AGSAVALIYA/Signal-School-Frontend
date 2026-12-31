import { useTranslation } from 'react-i18next';
import Segments from '../../shared/components/Segments';

export const kindOf = (params) => (params.get('kind') === 'marks' ? 'marks' : 'school');

// A class with the school's own card has two to print: that one, and the usual one with the marks of every subject.
export default function CardKind({ value, onChange }) {
  const { t } = useTranslation();
  return (
    <Segments
      aria-label={t('marks.reportCard')}
      items={[
        { value: 'school', label: t('cards.ofSchool') },
        { value: 'marks', label: t('cards.ofMarks') },
      ]}
      value={value}
      onChange={onChange}
      sx={{ mb: 2 }}
    />
  );
}
