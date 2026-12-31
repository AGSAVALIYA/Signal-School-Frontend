import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import Segments from '../../shared/components/Segments';
import { useSections } from '../../shared/components/SectionSelect';
import { useAuth } from '../../app/AuthContext';
import useMyClasses from '../students/useMyClasses';

const PATHS = { enter: '/marks', cards: '/marks/cards', results: '/marks/results' };

// The parts of "Marks": entering them, the school's own report card (for those who have a class with one), and what the marks come to.
// `query`: class and term go along.
export default function MarksTabs({ value, query }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { sections } = useSections();
  const { role } = useAuth();
  const { ids } = useMyClasses();
  const cards = value === 'cards' || sections.some((s) => s.reportForm && (role !== 'teacher' || ids.includes(s.id)));
  return (
    <Segments
      className="no-print"
      aria-label={t('nav.marks')}
      items={[
        { value: 'enter', label: t('results.tabs.enter') },
        ...(cards ? [{ value: 'cards', label: t('cards.tab') }] : []),
        { value: 'results', label: t('results.tabs.results') },
      ]}
      value={value}
      onChange={(to) => navigate(`${PATHS[to]}?${new URLSearchParams(Object.entries(query).filter(([, v]) => v))}`, { replace: true })}
      sx={{ mb: 2 }}
    />
  );
}
