import { Link as RouterLink } from 'react-router';
import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import DataTable from '../../shared/components/DataTable';
import { Rows, Topics } from '../../shared/components/pieces';
import useDesktop from '../../shared/hooks/useDesktop';
import { I } from '../../theme/icons';

// Every class in this month, and what is still open from the months before. A class opens its month.
export default function ClassProgress({ classes, sections, month }) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const teacherOf = (c) => sections.find((s) => s.id === c.id)?.classTeacher?.name;
  const to = (c) => `/syllabus?sectionId=${c.id}&month=${month}`;
  const bar = (done, total) =>
    total ? (
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 74px', gap: 1.5, alignItems: 'center', minWidth: 170 }}>
        <Topics aria-hidden done={done} total={total} />
        <span>{t('common.of', { done, total })}</span>
      </Box>
    ) : (
      <span className="quiet">{t('syllabus.nothing')}</span>
    );
  if (desktop)
    return (
      <DataTable
        label={t('nav.syllabus')}
        rows={classes}
        to={to}
        columns={[
          { key: 'name', title: t('students.fields.class'), cell: (c) => <b>{c.name}</b> },
          { key: 'teacher', title: t('classes.classTeacher'), cell: (c) => teacherOf(c) ?? '' },
          { key: 'month', title: t('syllabus.thisMonth'), cell: (c) => bar(c.monthDone, c.monthTotal) },
          { key: 'late', title: t('syllabus.earlier'), cell: (c) => c.late > 0 && <span className="tag">{t('syllabus.openCount', { count: c.late })}</span> },
          { key: 'year', title: t('syllabus.wholeYear'), num: true, cell: (c) => (c.total ? `${Math.round((100 * c.done) / c.total)}%` : '–') },
        ]}
      />
    );
  return (
    <Rows sx={{ '& .top': { display: 'flex', gap: 1, alignItems: 'baseline', mb: 0.75 }, '& .row > .main': { display: 'block' } }}>
      {classes.map((c) => (
        <RouterLink key={c.id} className="row" to={to(c)}>
          <span className="main">
            <span className="top">
              <b style={{ flex: 1 }}>{c.name}</b>
              <span className="end">{c.monthTotal ? t('common.of', { done: c.monthDone, total: c.monthTotal }) : t('syllabus.nothing')}</span>
            </span>
            {c.monthTotal > 0 && <Topics aria-hidden done={c.monthDone} total={c.monthTotal} />}
            {(teacherOf(c) || c.late > 0) && (
              <small>
                {teacherOf(c)}
                {c.late > 0 && (
                  <Box component="span" sx={{ display: 'block', color: 'warning.dark', fontWeight: 600 }}>
                    {t('syllabus.lateText', { count: c.late })}
                  </Box>
                )}
              </small>
            )}
          </span>
          <span className="go">
            <I.chevron />
          </span>
        </RouterLink>
      ))}
    </Rows>
  );
}
