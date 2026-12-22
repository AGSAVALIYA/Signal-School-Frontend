import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { fmtDate } from '../utils/format';
import { Rows, Topics } from './register';

const rowSx = {
  '& .row': { display: 'block', py: 1.25 },
  '& .top': { display: 'flex', gap: 1, alignItems: 'baseline', mb: 0.75 },
  '& .main b': { display: 'inline' },
};

// How far each subject is, one line per subject: [{ id, name, className?, done, total, lastCompletedOn? }]. Every topic
// is one piece of the line; the taught ones are filled.
export default function SubjectRows({ subjects }) {
  const { t } = useTranslation();
  return (
    <Rows sx={rowSx}>
      {subjects.map((s) => (
        <RouterLink key={s.id} className="row" to={`/syllabus/subjects/${s.id}`}>
          <span className="top">
            <span className="main">
              <b>{s.name}</b> {s.className && <small style={{ display: 'inline' }}>{s.className}</small>}
            </span>
            <span className="end">{t('common.of', { done: s.done, total: s.total })}</span>
          </span>
          <Topics aria-hidden done={s.done} total={s.total} />
          {s.lastCompletedOn && <small>{t('syllabus.lastUpdated', { date: fmtDate(s.lastCompletedOn) })}</small>}
        </RouterLink>
      ))}
    </Rows>
  );
}
