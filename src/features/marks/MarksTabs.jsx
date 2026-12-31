import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import Segments from '../../shared/components/Segments';

// The two halves of "Marks": entering them, and what they come to. `query`: class and term go along.
export default function MarksTabs({ value, query }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Segments
      className="no-print"
      aria-label={t('nav.marks')}
      items={[
        { value: 'enter', label: t('results.tabs.enter') },
        { value: 'results', label: t('results.tabs.results') },
      ]}
      value={value}
      onChange={(to) =>
        navigate(`${to === 'enter' ? '/marks' : '/marks/results'}?${new URLSearchParams(Object.entries(query).filter(([, v]) => v))}`, { replace: true })
      }
      sx={{ mb: 2 }}
    />
  );
}
