import { useTranslation } from 'react-i18next';
import { useGetPages } from '../../api/hooks';
import { EmptyState, ListSkeleton, PageHeader, PersonRow, Query, ShowMore } from '../../shared/components/ui';
import DataTable from '../../shared/components/DataTable';
import { Face } from '../../shared/components/LongList';
import { Rows } from '../../shared/components/pieces';
import useDesktop from '../../shared/hooks/useDesktop';
import { fmtDate } from '../../shared/utils/format';

// One row per child; the list helpers need an `id`.
const rowsOf = ({ pages }) => ({
  data: [...new Map(pages.flatMap((p) => p.data).map((r) => [r.studentId, { ...r, id: r.studentId }])).values()],
  meta: pages.at(-1).meta,
});

// Children whose last health check-up says "needs a doctor again", the longest waiting first.
export default function FollowUpsPage() {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const q = useGetPages('/health/follow-ups', undefined, { select: rowsOf });
  return (
    <>
      <PageHeader title={t('nav.followUps')} subtitle={t('followUps.subtitle')} help={t('followUps.help')} />
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) =>
          data.length ? (
            <>
              {desktop ? (
                <DataTable
                  label={t('nav.followUps')}
                  rows={data}
                  to={(r) => `/students/${r.id}?tab=health`}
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
                    { key: 'class', title: t('students.fields.class'), short: true, cell: (r) => r.sectionName },
                    { key: 'date', title: t('followUps.lastCheck'), short: true, cell: (r) => fmtDate(r.checkedOn) },
                    { key: 'notes', title: t('common.notes'), cell: (r) => r.notes },
                  ]}
                />
              ) : (
                <Rows>
                  {data.map((r) => (
                    <PersonRow
                      key={r.id}
                      photo={r.thumbUrl}
                      name={r.name}
                      to={`/students/${r.id}?tab=health`}
                      detail={[r.sectionName, t('followUps.checked', { date: fmtDate(r.checkedOn) }), r.notes].filter(Boolean).join(', ')}
                    />
                  ))}
                </Rows>
              )}
              <ShowMore q={q} />
            </>
          ) : (
            <EmptyState icon="health" title={t('followUps.none')} text={t('followUps.noneText')} />
          )
        }
      </Query>
    </>
  );
}
