import { Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { api } from '../../api/client';
import DataTable from '../../shared/components/DataTable';
import { Face } from '../../shared/components/LongList';
import { Row, Rows } from '../../shared/components/pieces';
import { EmptyState, ListSkeleton, PageHeader, Query } from '../../shared/components/ui';
import useDesktop from '../../shared/hooks/useDesktop';
import { useAction } from '../../shared/hooks/useNotify';
import { I } from '../../theme/icons';
import RegisterFilter from '../attendance/RegisterFilter';
import { Stars } from './Stars';
import useTime from './useTime';

// What all teachers did in some time: one line each, which opens the report. Only for those who may judge it.
export default function TeachersWorkPage() {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const run = useAction();
  const { time, year, set, query } = useTime();
  const q = useGet(time.ask && '/teacher-work', time.ask ?? undefined);
  const to = (r) => `/teacher-work/${r.userId}${query}`;
  const open = (q.data?.data ?? []).reduce((n, r) => n + r.toReview, 0);
  const planned = (r) => (r.planned ? t('common.of', { done: r.done, total: r.planned }) : '–');
  return (
    <>
      <PageHeader
        title={t('nav.teacherWork')}
        subtitle={open ? t('work.waiting', { count: open }) : undefined}
        help={t('help.teacherWork')}
        actions={
          <Button
            variant="tonal"
            startIcon={<I.download />}
            disabled={!q.data?.data.length}
            onClick={() => run(() => api.download('/teacher-work', { ...time.ask, format: 'xlsx' }, 'teachers-work.xlsx'))}
          >
            {t('common.downloadExcel')}
          </Button>
        }
      />
      <RegisterFilter time={time} year={year} classes={false} set={set} />
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) =>
          !data.length ? (
            <EmptyState icon="staff" title={t('work.noTeachers')} />
          ) : desktop ? (
            <DataTable
              label={t('nav.teacherWork')}
              rows={data}
              rowKey="userId"
              to={to}
              columns={[
                {
                  key: 'name',
                  title: t('common.name'),
                  cell: (r) => (
                    <>
                      <Face name={r.name} src={r.thumbUrl} />
                      <b>{r.name}</b>
                    </>
                  ),
                },
                { key: 'done', title: t('work.topicsDone'), num: true, cell: planned },
                { key: 'activities', title: t('work.activitiesTitle'), num: true, cell: (r) => r.activities },
                { key: 'photos', title: t('work.photosTitle'), num: true, cell: (r) => r.photos },
                { key: 'bare', title: t('work.withoutPhoto'), num: true, cell: (r) => r.withoutPhotos || '–' },
                { key: 'open', title: t('work.toReview'), num: true, cell: (r) => (r.toReview ? <b>{r.toReview}</b> : '–') },
                { key: 'rating', title: t('work.rating'), cell: (r) => (r.rating ? <Stars value={r.rating} /> : '–') },
                { key: 'month', title: t('work.review'), cell: (r) => (r.monthRating ? <Stars value={r.monthRating} /> : '–') },
              ]}
            />
          ) : (
            <Rows>
              {data.map((r) => (
                <Row
                  key={r.userId}
                  to={to(r)}
                  face={<Face name={r.name} src={r.thumbUrl} />}
                  title={r.name}
                  detail={[
                    r.planned > 0 && `${t('work.topicsDone')}: ${planned(r)}`,
                    t('work.photos', { count: r.photos }),
                    r.toReview > 0 && t('work.waiting', { count: r.toReview }),
                    r.monthRating && `${t('work.review')}: ${r.monthRating}`,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  end={r.rating ? <Stars value={r.rating} size={14} /> : undefined}
                />
              ))}
            </Rows>
          )
        }
      </Query>
    </>
  );
}
