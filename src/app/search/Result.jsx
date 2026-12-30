import { styled } from '@mui/material/styles';
import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Face, GAP } from '../../shared/components/LongList';
import { Row } from '../../shared/components/pieces';
import { fmtDate } from '../../shared/utils/format';
import { layer, press } from '../../theme/theme';
import { I } from '../../theme/icons';
import { homeOf, whereIs } from '../places';
import { marked } from './words';

// How something that was found looks in the list and where it leads: { to, find, face or icon, title, detail, keep }.
// `keep`: what is remembered of it (recent.js).
const VIEWS = {
  students: (x, { t }) => ({
    to: `/students/${x.id}`,
    face: <Face name={x.name} src={x.thumbUrl} />,
    detail: [x.status === 'active' ? x.sectionName : t(`students.statuses.${x.status}`), `GR ${x.grNumber}`],
  }),
  staff: (x, { t }) => ({
    to: `/staff/${x.id}`,
    face: <Face name={x.name} src={x.thumbUrl} />,
    detail: [t(`staff.roles.${x.role}`), x.status === 'inactive' && t('staff.inactive')],
  }),
  sections: (x, { t, tabs }) => ({ to: homeOf('sections', tabs)?.to(x), icon: 'classes', detail: [x.teacherName ?? t('classes.noClassTeacher')] }),
  subjects: (x) => ({ to: `/syllabus/subjects/${x.id}`, icon: 'syllabus', detail: [x.sectionName] }),
  topics: (x, { t }) => ({
    to: `/syllabus/subjects/${x.subjectId}`,
    find: `${x.chapter ? 'chapter' : 'topic'}-${x.id}`,
    icon: 'syllabus',
    detail: [x.chapter && t('search.chapter'), x.sectionName, x.subjectName, !x.chapter && t('search.inChapter', { name: x.chapterName })],
    keep: `subjects:${x.subjectId}`,
  }),
  holidays: (x, { t }) => ({
    to: '/holidays',
    find: `holiday-${x.from}`,
    icon: 'holidays',
    detail: [[...new Set([x.from, x.to])].map(fmtDate).join(' – '), x.type !== 'holiday' && t(`holidays.types.${x.type}`)],
    keep: 'places:holidays',
  }),
  activities: (x, { t }) => ({
    to: '/classes?tab=activities',
    find: `activity-${x.id}`,
    icon: 'classes',
    detail: [t('search.in', { place: `${t('nav.classesSubjects')}, ${t('classes.tabs.activities')}` })],
    keep: 'places:activities',
  }),
  years: (x, { t }) => ({ to: '/years', find: `year-${x.id}`, icon: 'years', detail: [t(`year.status.${x.status}`)], keep: 'places:years' }),
  places: (x, { t }) => ({ to: x.to, find: x.find, icon: x.icon, title: t(x.name), detail: [whereIs(t, x)] }),
};

// The other tabs of the best child, class or person, small and in reach; one block with the row above.
const FLAT_BELOW = { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 };
const Pills = styled('div')(({ theme: th }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
  marginTop: th.md.strong ? 0 : -GAP,
  padding: '2px 16px 14px 74px',
  backgroundColor: th.md.surface,
  [th.breakpoints.down('sm')]: { paddingInlineStart: 16 },
  '& a': {
    ...press(20),
    ...layer,
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    boxSizing: 'border-box',
    padding: '4px 14px 4px 10px',
    fontSize: '0.95rem',
    fontWeight: 600,
    lineHeight: 1.2,
    textDecoration: 'none',
    color: th.md.onSecondaryContainer,
    backgroundColor: th.md.secondaryContainer,
    ...(th.md.strong && { boxShadow: `inset 0 0 0 2px ${th.md.onSecondaryContainer}` }),
    '& svg': { fontSize: 19 },
    // 44 px for a thumb, 40 for the eye.
    '&::before': { content: '""', position: 'absolute', inset: '-2px 0' },
    '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: 2 },
  },
}));

const Hit = styled('mark')(({ theme: th }) => ({ background: 'none', color: th.md.primary, fontWeight: 800 }));
const Marked = ({ text, words }) => marked(text, words).map((p, i) => (p.hit ? <Hit key={i}>{p.text}</Hit> : p.text));

// One line of the search. `pills`: with its tabs below.
export default function Result({ x, words = [], who, onOpen, pills }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const tabs = who.tabs(x.kind, x);
  const tab = x.tab && tabs.find((y) => y.id === x.tab.id);
  const view = VIEWS[x.kind](x, { t, tabs });
  const keep = view.keep ?? `${x.kind}:${x.id}`;
  // On the page that is open the screen glides to the place instead of starting at the top.
  const link = (to, find, what) => ({
    to,
    state: find ? { find } : undefined,
    preventScrollReset: Boolean(find) && to.split('?')[0] === pathname,
    onClick: () => onOpen(what),
  });
  const { to, find } = tab ? { to: tab.to(x), find: tab.find } : view;
  if (!to) return null;
  const shown = pills ? tabs.filter((y) => y !== tab && !y.quiet && y.to(x) !== to) : [];
  return (
    <>
      <Row
        {...link(to, find, tab ? `${keep}:${tab.id}` : keep)}
        style={shown.length ? FLAT_BELOW : undefined}
        icon={(!view.face && tab?.icon) || view.icon}
        face={view.face}
        title={
          <>
            <Marked text={view.title ?? x.name} words={words} />
            {tab && `, ${t(tab.name)}`}
          </>
        }
        detail={view.detail.filter(Boolean).join(', ')}
      />
      {shown.length > 0 && (
        <Pills role="group" aria-label={t('search.placesOf', { name: x.name })}>
          {shown.map((y) => {
            const Icon = I[y.icon];
            return (
              <Link key={y.id} {...link(y.to(x), y.find, `${keep}:${y.id}`)}>
                <Icon />
                {t(y.name)}
              </Link>
            );
          })}
        </Pills>
      )}
    </>
  );
}
