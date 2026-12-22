import { Card } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { fmtDate } from '../utils/format';
import LongList from './LongList';

const rowSx = {
  '& .row': { display: 'grid', gap: 0.75, py: 1.5 },
  '& .top': { display: 'flex', gap: 1, alignItems: 'baseline' },
  '& .main': { fontWeight: 600 },
};

// How far each subject is, one line per subject: [{ id, name, done, total, percent, lastCompletedOn? }]
export default function SubjectRows({ subjects }) {
  const { t } = useTranslation();
  return (
    <Card>
      <LongList sx={rowSx}>
        {subjects.map((s) => (
          <RouterLink key={s.id} className="row" to={`/syllabus/subjects/${s.id}`}>
            <span className="top">
              <span className="main">{s.name}</span> <small>{t('today.topicsShort', { done: s.done, total: s.total })}</small>
            </span>
            {/* The bar shows what "8 of 16 topics" says already. */}
            <span className="bar" aria-hidden>
              <i className={s.percent >= 100 ? 'full' : undefined} style={{ width: `${Math.min(s.percent, 100)}%` }} />
            </span>
            {s.lastCompletedOn && <small>{t('syllabus.lastUpdated', { date: fmtDate(s.lastCompletedOn) })}</small>}
          </RouterLink>
        ))}
      </LongList>
    </Card>
  );
}
