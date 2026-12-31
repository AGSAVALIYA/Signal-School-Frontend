import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { Row, Rows, Section, Topics } from '../../shared/components/pieces';
import { monthOf } from './topics';

const SHOWN = 6;
const rowSx = {
  '& a.subject': { display: 'block' },
  '& .top': { display: 'flex', gap: 1, alignItems: 'baseline', mb: 0.75 },
  '& .top b': { display: 'inline' },
  '& .top small': { display: 'inline' },
};

// What the teacher has planned for this month and how much of it is taught, one line for each subject. Every line opens the
// syllabus, where topics are ticked. `several`: the classes are named, as there is more than one.
export default function TopicsThisMonth({ subjects, several }) {
  const { t } = useTranslation();
  const { lines, done, total } = monthOf(subjects);
  return (
    <Section title={t('today.topicsMonth')} note={total ? t('syllabus.monthText', { done, total }) : t('syllabus.nothing')}>
      <Rows sx={rowSx}>
        {lines.slice(0, SHOWN).map((x) => (
          <RouterLink key={x.key} className="row subject" to="/syllabus">
            <span className="top">
              <span className="main">
                <b>{x.name}</b> {several && <small>{x.classes.join(', ')}</small>}
              </span>
              <span className="end">{t('common.of', { done: x.done, total: x.total })}</span>
            </span>
            <Topics aria-hidden done={x.done} total={x.total} />
          </RouterLink>
        ))}
        <Row to="/syllabus" icon="syllabus" title={t(total ? 'today.markTopics' : 'nav.syllabus')} />
      </Rows>
    </Section>
  );
}
