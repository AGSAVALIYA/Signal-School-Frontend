import { useState } from 'react';
import { Link as RouterLink, useLocation, useParams } from 'react-router';
import { Accordion, AccordionDetails, AccordionSummary, Alert, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { Blocks, Topics } from '../../shared/components/pieces';
import { EmptyState, PageHeader, Query } from '../../shared/components/ui';
import { useAction } from '../../shared/hooks/useNotify';
import { monthName, todayISO } from '../../shared/utils/format';
import { can } from '../../shared/utils/permissions';
import { I } from '../../theme/icons';
import { useBookLinks } from '../books/links';
import PlanEditor from './PlanEditor';
import TopicLines, { TaughtFields, useTicks } from './TopicLines';

// One subject of one class for the whole year, month by month. The principal changes the plan here.
export default function SubjectPlanPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const find = useLocation().state?.find; // `topic-12`: what was found by the search
  const { me, role, access } = useAuth();
  const { readOnly } = useYear();
  const [editing, setEditing] = useState(false);
  const run = useAction();
  const q = useGet(`/syllabus/subjects/${id}`);
  const save = useSend((body) => api.put(`/syllabus/subjects/${id}`, body), { invalidate: ['/syllabus', '/today', '/dashboard'] });
  const [taught, setTaught] = useState({ date: todayISO(), teacherId: '' });
  const ticks = useTicks(taught);
  const link = useBookLinks();
  // A teacher ticks topics of their own subjects, or of every subject of the class whose class teacher they are.
  const subject = q.data?.data.subject;
  const own = useGet(role === 'teacher' && subject ? '/assignments' : null, { userId: me.id, classSectionId: subject?.classSectionId });
  const teachesIt = role !== 'teacher' || (own.data?.data ?? []).some((a) => a.role === 'class_teacher' || a.subjectId === subject?.id);
  const mayTick = can(access, 'syllabus.complete') && !readOnly;
  const mine = mayTick && teachesIt;
  const thisMonth = Number(todayISO().slice(5, 7));
  return (
    <Query q={q}>
      {({ data }) => {
        const className = data.subject.ClassSection?.name;
        const planned = data.months.filter((m) => data.topics.some((x) => x.month === m));
        const found = data.topics.find((x) => find === `topic-${x.id}`);
        return (
          <>
            <PageHeader
              back
              title={data.subject.name}
              tabTitle={[data.subject.name, className].filter(Boolean).join(', ')}
              subtitle={[className, data.topics.length > 0 && t('syllabus.progressText', data.progress)].filter(Boolean).join(', ')}
              aside={
                !editing &&
                can(access, 'marks.write') &&
                teachesIt && (
                  <Button startIcon={<I.marks />} component={RouterLink} to={`/marks?sectionId=${data.subject.classSectionId}&subjectId=${data.subject.id}`}>
                    {t('nav.marks')}
                  </Button>
                )
              }
              actions={
                can(access, 'syllabus.edit') &&
                teachesIt &&
                !readOnly &&
                !editing && (
                  <Button startIcon={<I.edit />} variant="tonal" onClick={() => setEditing(true)}>
                    {t('syllabus.edit')}
                  </Button>
                )
              }
            />
            {!editing && data.progress.total > 0 && <Topics aria-hidden done={data.progress.done} total={data.progress.total} style={{ marginBottom: 20 }} />}
            {editing ? (
              <PlanEditor
                data={data}
                open={thisMonth}
                saving={save.isPending}
                onCancel={() => setEditing(false)}
                onSave={async (body) => (await run(() => save.mutateAsync(body), t('common.saved'))) && setEditing(false)}
              />
            ) : planned.length ? (
              <Stack sx={{ gap: 2 }}>
                {mayTick && !teachesIt && own.data && <Alert severity="info">{t('syllabus.notMine')}</Alert>}
                {mine && <TaughtFields value={taught} onChange={setTaught} />}
                <Blocks>
                  {planned.map((m) => {
                    const items = data.topics.filter((x) => x.month === m).map((x) => ({ ...x, mine }));
                    const done = items.filter(ticks.isDone).length;
                    return (
                      <Accordion
                        key={`${m}${found?.month === m ? find : ''}`}
                        data-find={`month-${m}`}
                        defaultExpanded={found ? found.month === m : m === thisMonth}
                      >
                        <AccordionSummary expandIcon={<I.expand />}>
                          <Typography sx={{ fontWeight: 700, flex: 1 }}>{monthName(m)}</Typography>
                          {done === items.length && <I.done color="success" sx={{ mx: 0.5, flexShrink: 0 }} />}
                          <Typography sx={{ color: 'text.secondary', mr: 1, fontVariantNumeric: 'tabular-nums' }}>
                            {t('common.of', { done, total: items.length })}
                          </Typography>
                        </AccordionSummary>
                        <AccordionDetails sx={{ px: 0 }}>
                          <TopicLines
                            lines={items.map((x) => ({ key: x.id, content: x.content, items: [x] }))}
                            ticks={ticks}
                            pageOf={(line) => link({ sectionId: data.subject.classSectionId, subject: data.subject.name, month: m, content: line.content })}
                          />
                        </AccordionDetails>
                      </Accordion>
                    );
                  })}
                </Blocks>
              </Stack>
            ) : (
              <EmptyState
                icon="syllabus"
                title={t('syllabus.empty')}
                text={can(access, 'syllabus.edit') ? undefined : t('syllabus.emptyText')}
                action={
                  can(access, 'syllabus.edit') &&
                  !readOnly && (
                    <Button variant="contained" onClick={() => setEditing(true)}>
                      {t('syllabus.addTopics')}
                    </Button>
                  )
                }
              />
            )}
          </>
        );
      }}
    </Query>
  );
}
