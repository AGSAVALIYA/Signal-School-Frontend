import { useState } from 'react';
import { keepPreviousData } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { Alert, Box, Button, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { Link as RouterLink } from 'react-router';
import SectionSelect, { useSections } from '../../shared/components/SectionSelect';
import { EmptyState, ListSkeleton, PageHeader, Query } from '../../shared/components/ui';
import { Row, Rows, Section, Topics } from '../../shared/components/pieces';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { monthName, todayISO } from '../../shared/utils/format';
import { can, isStaff } from '../../shared/utils/permissions';
import { I } from '../../theme/icons';
import Shelf from '../books/Shelf';
import { useBookLinks } from '../books/links';
import ClassProgress from './ClassProgress';
import { byClass, together } from './plan';
import TopicLines, { TaughtFields, useTicks } from './TopicLines';
import YearMonths from './YearMonths';

const inOneRow = { gridColumn: '1 / -1' };

// One subject in this month: its topics to tick, for one class or for several taught together.
function SubjectBlock({ group, ticks, mayTick, month, link }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const several = group.classes.length > 1;
  const items = group.lines.flatMap((l) => l.items);
  const open = items.filter((x) => x.mine && !ticks.isDone(x));
  const openLines = group.lines.filter((l) => l.items.some((x) => x.mine && !ticks.isDone(x)));
  const markAll = async () => {
    if (await confirm({ title: t('syllabus.markAllConfirm', { count: openLines.length, name: group.name }), confirmLabel: t('syllabus.markAll') }))
      ticks.set(open, true);
  };
  return (
    <Section
      title={group.name}
      note={several ? group.classes.map((c) => c.name).join(', ') : undefined}
      action={
        <Button size="small" endIcon={<I.chevron />} component={RouterLink} to={`/syllabus/subjects/${group.classes[0].subjectId}`}>
          {t('syllabus.wholeYear')}
        </Button>
      }
    >
      <Stack sx={{ gap: 1 }}>
        <TopicLines
          lines={group.lines}
          ticks={ticks}
          pageOf={(line) => line.items.map((x) => link({ sectionId: x.sectionId, subject: group.name, month, content: line.content })).find(Boolean)}
        />
        {mayTick && openLines.length > 1 && (
          <Button size="small" onClick={markAll} startIcon={<I.tick />} sx={{ alignSelf: 'flex-start' }}>
            {t('syllabus.markAll')}
          </Button>
        )}
      </Stack>
    </Section>
  );
}

// The plan of a month. Teachers tick what they taught, in their own subjects; the principal and the office see first how far
// every class is, and a tap on a class opens its month.
export default function SyllabusPage() {
  const { t } = useTranslation();
  const { role, access } = useAuth();
  const { readOnly } = useYear();
  const office = isStaff(role) || role === 'clerk';
  const [params, setParams] = useSearchParams();
  const change = (values) =>
    setParams(
      (old) => {
        const now = new URLSearchParams(old);
        for (const [k, v] of Object.entries(values)) v ? now.set(k, String(v)) : now.delete(k);
        return now;
      },
      { replace: true },
    );
  // A class of another year or school in the address: as if none was chosen.
  const { sections, isSuccess } = useSections();
  const wanted = Number(params.get('sectionId')) || null;
  const sectionId = isSuccess && !sections.some((s) => s.id === wanted) ? null : wanted;
  const month = Number(params.get('month')) || undefined;
  const overview = office && !sectionId;
  const progress = useGet(overview ? '/syllabus/progress' : null, { month }, { placeholderData: keepPreviousData });
  const plan = useGet(overview ? null : '/syllabus/plan', { month, sectionId: sectionId ?? undefined }, { placeholderData: keepPreviousData });
  const [taught, setTaught] = useState({ date: todayISO(), teacherId: '' });
  const ticks = useTicks(taught);
  const link = useBookLinks();
  const head = (at, months, { total, done }) => (
    <>
      <YearMonths months={months} month={at} onPick={(m) => change({ month: m })} />
      <Box aria-live="polite">
        <Box component="h2" sx={{ m: 0, typography: 'h2' }}>
          {monthName(at)}
        </Box>
        <Box sx={{ color: 'text.secondary', mb: 1 }}>{total ? t('syllabus.monthText', { done, total }) : t('syllabus.nothing')}</Box>
        {total > 0 && <Topics aria-hidden done={done} total={total} />}
      </Box>
    </>
  );
  return (
    <>
      <PageHeader title={t('nav.syllabus')} help={t(office ? 'help.syllabusOffice' : 'help.syllabus')} />
      <SectionSelect
        allowAll
        allLabel={office ? undefined : t('syllabus.mySubjects')}
        value={sectionId}
        onChange={(v) => change({ sectionId: v })}
        sx={{ mb: 2, maxWidth: { sm: 280 } }}
      />
      {overview ? (
        <Query q={progress} loading={<ListSkeleton />}>
          {({ data, meta }) => {
            const classes = byClass(data);
            if (!classes.length) return <EmptyState icon="syllabus" title={t('syllabus.noSubjects')} />;
            const sum = (k) => classes.reduce((n, c) => n + c[k], 0);
            return (
              <Stack sx={{ gap: 2.5 }}>
                {head(meta.month, meta.months, { total: sum('monthTotal'), done: sum('monthDone') })}
                <ClassProgress classes={classes} sections={sections} month={meta.month} />
              </Stack>
            );
          }}
        </Query>
      ) : (
        <Query q={plan} loading={<ListSkeleton />}>
          {({ data }) => {
            const groups = together(data.subjects);
            if (!groups.length) return <EmptyState icon="syllabus" title={t('syllabus.noSubjects')} />;
            const idle = groups.filter((g) => !g.lines.length);
            const items = groups.flatMap((g) => g.lines.flatMap((l) => l.items));
            const mine = data.subjects.some((s) => s.mine);
            const mayTick = can(access, 'syllabus.complete') && !readOnly && mine;
            const shown = mayTick ? ticks : { ...ticks, mayChange: () => false };
            const visible = mayTick
              ? groups
              : groups.map((g) => ({ ...g, lines: g.lines.map((l) => ({ ...l, items: l.items.map((x) => ({ ...x, mine: false })) })) }));
            return (
              <Box
                sx={{ display: 'grid', columnGap: 5, rowGap: 3, alignItems: 'start', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 380px), 1fr))' }}
              >
                <Stack sx={{ gap: 2.5, ...inOneRow }}>
                  {head(data.month, data.months, { total: items.length, done: items.filter(ticks.isDone).length })}
                  {can(access, 'syllabus.complete') && !readOnly && !mine && <Alert severity="info">{t('syllabus.notMine')}</Alert>}
                  {mayTick && items.length > 0 && <TaughtFields value={taught} onChange={setTaught} />}
                </Stack>
                {visible
                  .filter((g) => g.lines.length)
                  .map((g) => (
                    <SubjectBlock key={g.key} group={g} ticks={shown} mayTick={mayTick} month={data.month} link={link} />
                  ))}
                {idle.length > 0 && (
                  <Section title={t('syllabus.nothingIn', { month: monthName(data.month) })} sx={inOneRow}>
                    <Rows>
                      {idle.map((g) => (
                        <Row key={g.key} to={`/syllabus/subjects/${g.classes[0].subjectId}`} title={g.name} detail={g.classes.map((c) => c.name).join(', ')} />
                      ))}
                    </Rows>
                  </Section>
                )}
              </Box>
            );
          }}
        </Query>
      )}
      <Shelf sectionId={sectionId} sx={{ mt: 4 }} />
    </>
  );
}
