import { useSearchParams } from 'react-router';
import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import SectionSelect from '../../shared/components/SectionSelect';
import { EmptyState, ListSkeleton, PageHeader, Query } from '../../shared/components/ui';
import SubjectRows from '../../shared/components/SubjectRows';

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
      <PageHeader title={t('nav.syllabus')} help={t('help.syllabus')} />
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
            // Computers: several classes side by side.
            <Box sx={{ display: 'grid', gap: 3, alignItems: 'start', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))' }}>
              {groups.map((g) => (
                <Box key={g.key}>
                  <Typography variant="h2" gutterBottom>
                    {g.key === 'mine' ? t('syllabus.mySubjects') : g.key}
                  </Typography>
                  <SubjectRows
                    subjects={g.items.map((r) => ({ ...r, id: r.subjectId, name: g.key === 'mine' ? `${r.subjectName} · ${r.sectionName}` : r.subjectName }))}
                  />
                </Box>
              ))}
            </Box>
          );
        }}
      </Query>
    </>
  );
}
