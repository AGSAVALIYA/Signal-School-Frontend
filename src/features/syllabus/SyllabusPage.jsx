import { useSearchParams } from 'react-router';
import { useState } from 'react';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import SectionSelect, { useSections } from '../../shared/components/SectionSelect';
import { EmptyState, ListSkeleton, PageHeader, Query } from '../../shared/components/ui';
import { Section } from '../../shared/components/pieces';
import SubjectRows from '../../shared/components/SubjectRows';

// Teachers see their own subjects; the rest of the school is one tap away. The office sees every class.
export default function SyllabusPage() {
  const { t } = useTranslation();
  const { role } = useAuth();
  const progress = useGet('/syllabus/progress');
  const mine = useGet(role === 'teacher' ? '/today' : null);
  const mineIds = new Set((mine.data?.data.subjects || []).map((s) => s.id));
  const [others, showOthers] = useState(false);
  const [params, setParams] = useSearchParams();
  // A class of another year or school in the address: all classes, as the box above the list says.
  const { sections, isSuccess } = useSections();
  const wanted = Number(params.get('sectionId')) || null;
  const sectionId = isSuccess && !sections.some((s) => s.id === wanted) ? null : wanted;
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
          const onlyMine = role === 'teacher' && mineIds.size > 0 && !sectionId && !others;
          const data = onlyMine ? all.filter((r) => mineIds.has(r.subjectId)) : sectionId ? all.filter((r) => r.sectionId === sectionId) : all;
          if (!data.length) return <EmptyState icon="syllabus" title={t('syllabus.noSubjects')} />;
          const severalClasses = new Set(data.filter((r) => mineIds.has(r.subjectId)).map((r) => r.sectionId)).size > 1;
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
            <Box
              sx={{ display: 'grid', columnGap: 5, rowGap: 3, alignItems: 'start', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))' }}
            >
              {groups.map((g) => (
                <Section key={g.key} title={g.key === 'mine' ? t('syllabus.mySubjects') : g.key}>
                  <SubjectRows
                    subjects={g.items.map((r) => ({
                      ...r,
                      id: r.subjectId,
                      name: r.subjectName,
                      className: g.key === 'mine' && severalClasses ? r.sectionName : undefined,
                    }))}
                  />
                </Section>
              ))}
              {onlyMine && all.length > data.length && (
                <Button onClick={() => showOthers(true)} sx={{ gridColumn: '1 / -1', justifySelf: 'start', ml: -1 }}>
                  {t('syllabus.showOthers')}
                </Button>
              )}
            </Box>
          );
        }}
      </Query>
    </>
  );
}
