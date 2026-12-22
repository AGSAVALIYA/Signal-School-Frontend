import { Box } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGetPages } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import ContactButtons from '../../shared/components/ContactButtons';
import { EmptyState, ListSkeleton, PageHeader, PersonRow, Query, ShowMore } from '../../shared/components/ui';
import { Rows } from '../../shared/components/register';
import { fmtDate } from '../../shared/utils/format';

// One row per child; the list helpers need an `id`.
const rowsOf = ({ pages }) => ({
  data: [...new Map(pages.flatMap((p) => p.data).map((r) => [r.studentId, { ...r, id: r.studentId }])).values()],
  meta: pages.at(-1).meta,
});

// Children whose last health check-up says "needs a doctor again", the longest waiting first.
export default function FollowUpsPage() {
  const { t } = useTranslation();
  const { school } = useAuth();
  const q = useGetPages('/health/follow-ups', undefined, { select: rowsOf });
  return (
    <>
      <PageHeader title={t('nav.followUps')} subtitle={t('followUps.subtitle')} help={t('followUps.help')} />
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) =>
          data.length ? (
            <Box sx={{ maxWidth: 720 }}>
              <Rows>
                {data.map((r) => (
                  <PersonRow
                    key={r.id}
                    photo={r.thumbUrl}
                    name={r.name}
                    to={`/students/${r.id}?tab=health`}
                    detail={[r.sectionName, t('followUps.checked', { date: fmtDate(r.checkedOn) }), r.notes].filter(Boolean).join(', ')}
                    actions={
                      <ContactButtons
                        phone={r.guardianPhone}
                        language={r.guardianLanguage}
                        message="contact.followUpMessage"
                        params={{ name: r.name, school: school?.name, date: fmtDate(r.checkedOn) }}
                      />
                    }
                  />
                ))}
              </Rows>
              <ShowMore q={q} />
            </Box>
          ) : (
            <EmptyState icon="health" title={t('followUps.none')} text={t('followUps.noneText')} />
          )
        }
      </Query>
    </>
  );
}
