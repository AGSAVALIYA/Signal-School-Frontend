import { Link as RouterLink, useSearchParams } from 'react-router';
import { Box, Card, CardActionArea, CardContent, Grid, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import SectionSelect from '../../shared/components/SectionSelect';
import { EmptyState, ListSkeleton, PageHeader, ProgressBar, Query } from '../../shared/components/ui';
import { fmtDate } from '../../shared/utils/format';

// Teachers see their own subjects first; everyone can open any subject of the school.
export default function SyllabusPage() {
  const { t } = useTranslation();
  const { role } = useAuth();
  const progress = useGet('/syllabus/progress');
  const mine = useGet(role === 'teacher' ? '/today' : null);
  const mineIds = new Set((mine.data?.data.subjects || []).map((s) => s.id));
  const [params, setParams] = useSearchParams();
  const sectionId = Number(params.get('sectionId')) || null;
  return (
    <>
      <PageHeader icon="syllabus" title={t('nav.syllabus')} help={t('help.syllabus')} />
      <SectionSelect
        allowAll
        value={sectionId}
        onChange={(v) => setParams(v ? { sectionId: String(v) } : {}, { replace: true })}
        sx={{ mb: 2, maxWidth: { sm: 280 } }}
      />
      <Query q={progress} loading={<ListSkeleton />}>
        {({ data: all }) => {
          if (role === 'teacher' && mine.isLoading) return <ListSkeleton />; // own subjects come first, without jumping there later
          const data = sectionId ? all.filter((r) => r.sectionId === sectionId) : all;
          if (!data.length) return <EmptyState icon="syllabus" title={t('syllabus.noSubjects')} />;
          const groups = [];
          const sorted = role === 'teacher' ? [...data].sort((a, b) => Number(mineIds.has(b.subjectId)) - Number(mineIds.has(a.subjectId))) : data;
          sorted.forEach((r) => {
            const key = role === 'teacher' && mineIds.has(r.subjectId) ? 'mine' : r.sectionName;
            let g = groups.find((x) => x.key === key);
            if (!g) groups.push((g = { key, items: [] }));
            g.items.push(r);
          });
          return (
            <Stack sx={{ gap: 3 }}>
              {groups.map((g) => (
                <Box key={g.key}>
                  <Typography variant="h2" gutterBottom>
                    {g.key === 'mine' ? t('syllabus.mySubjects') : g.key}
                  </Typography>
                  <Grid container spacing={2}>
                    {g.items.map((r) => (
                      <Grid size={{ xs: 12, sm: 6, md: 4 }} key={r.subjectId}>
                        <Card>
                          <CardActionArea component={RouterLink} to={`/syllabus/subjects/${r.subjectId}`} sx={{ p: 0 }}>
                            <CardContent>
                              <Typography sx={{ fontWeight: 700 }}>
                                {r.subjectName}
                                {g.key === 'mine' ? ` · ${r.sectionName}` : ''}
                              </Typography>
                              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
                                {t('syllabus.progressText', { done: r.done, total: r.total, percent: r.percent })}
                              </Typography>
                              <ProgressBar percent={r.percent} />
                              {r.lastCompletedOn && (
                                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                  {t('syllabus.lastUpdated', { date: fmtDate(r.lastCompletedOn) })}
                                </Typography>
                              )}
                            </CardContent>
                          </CardActionArea>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              ))}
            </Stack>
          );
        }}
      </Query>
    </>
  );
}
