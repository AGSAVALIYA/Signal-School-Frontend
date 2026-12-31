import { useState } from 'react';
import { Button, Stack } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useGetPages } from '../../api/hooks';
import { useYear } from '../../app/YearContext';
import { EmptyState, ListSkeleton, PageHeader, Query, ShowMore } from '../../shared/components/ui';
import { useAuth } from '../../app/AuthContext';
import { I } from '../../theme/icons';
import RegisterFilter from '../attendance/RegisterFilter';
import useTime from './useTime';
import WorkCard from './WorkCard';
import WorkDialog from './WorkDialog';

// Everything a teacher has marked as done, with its photos. More photos and another note can be added here.
export default function MyWorkPage() {
  const { t } = useTranslation();
  const { me } = useAuth();
  const { readOnly } = useYear();
  const { time, year, set } = useTime();
  const [open, setOpen] = useState(null);
  const q = useGetPages(time.ask && '/my-work', time.ask ?? undefined, { pageSize: 30 });
  return (
    <>
      <PageHeader
        back="/me"
        title={t('work.mine')}
        subtitle={q.data ? t('work.activities', { count: q.data.meta.total }) : undefined}
        help={t('help.myWork')}
      />
      <RegisterFilter time={time} year={year} classes={false} set={set} />
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) =>
          data.length ? (
            <>
              <Stack sx={{ gap: 1.5, maxWidth: 820 }}>
                {data.map((w) => (
                  <WorkCard
                    key={w.id}
                    work={w}
                    action={
                      !readOnly && (
                        <Button size="small" startIcon={<I.edit />} onClick={() => setOpen(w)} aria-label={`${t('common.edit')}: ${w.content}`}>
                          {t('common.edit')}
                        </Button>
                      )
                    }
                  />
                ))}
              </Stack>
              <ShowMore q={q} />
            </>
          ) : (
            <EmptyState
              icon="syllabus"
              title={t('work.none')}
              text={t('work.noneText')}
              action={
                <Button variant="contained" component={RouterLink} to="/syllabus">
                  {t('today.markTopics')}
                </Button>
              }
            />
          )
        }
      </Query>
      {open && (
        <WorkDialog
          content={open.content}
          items={[{ workId: open.id, completedBy: me.id }]}
          mayChange={() => true}
          canTakeBack={false}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
