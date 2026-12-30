import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { Alert, AppBar, Avatar, Box, Button, Drawer, IconButton, Toolbar, Typography, useMediaQuery } from '@mui/material';
import { styled, useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useAuth } from './AuthContext';
import { can, isStaff } from '../shared/utils/permissions';
import YearBanner from './YearBanner';
import { dismissFailures, useQueue } from '../features/attendance/offlineQueue';
import { fmtDate, initials } from '../shared/utils/format';
import useOnline from '../shared/hooks/useOnline';
import { I } from '../theme/icons';
import { pageArrived } from '../shared/motion/motion';
import { SPRING } from '../shared/motion/springs';
import { NAV_SPACE } from '../shared/utils/layout';
import { useNotify } from '../shared/hooks/useNotify';
import { Row, Rows } from '../shared/components/pieces';

const DRAWER = 256;
const LOGO = '/sslogo.png';
const BAR = { xs: 60, sm: 68 };

// Navigation is data, filtered by permission: add a page by adding one entry. `group` orders the side menu.
const NAV = [
  { to: '/', key: 'today', icon: 'today', group: 'daily', show: (r) => !isStaff(r) && r !== 'clerk' },
  { to: '/dashboard', key: 'today', icon: 'today', group: 'daily', show: (r) => can(r, 'reports.view') && r !== 'teacher' },
  { to: '/attendance', key: 'attendance', icon: 'attendance', group: 'daily', show: () => true },
  { to: '/students', key: 'students', icon: 'students', group: 'daily', show: () => true },
  { to: '/syllabus', key: 'syllabus', icon: 'syllabus', group: 'daily', show: () => true },
  { to: '/marks', key: 'marks', icon: 'marks', group: 'daily', show: (r) => can(r, 'marks.write') },
  { to: '/follow-ups', key: 'followUps', icon: 'health', group: 'daily', show: (r) => can(r, 'reports.view') },
  { to: '/classes', key: 'classesSubjects', icon: 'classes', group: 'setup', show: (r) => can(r, 'structure.manage') },
  { to: '/staff', key: 'staff', icon: 'staff', group: 'setup', show: (r) => can(r, 'users.manage') },
  { to: '/years', key: 'years', icon: 'years', group: 'setup', show: (r) => can(r, 'years.manage') },
  { to: '/holidays', key: 'holidays', icon: 'holidays', group: 'setup', show: (r) => can(r, 'structure.manage') },
  { to: '/school', key: 'school', icon: 'school', group: 'setup', show: (r) => can(r, 'school.manage') },
  { to: '/audit', key: 'audit', icon: 'audit', group: 'other', show: (r) => can(r, 'audit.view') },
  { to: '/me', key: 'me', icon: 'me', group: 'other', show: () => true },
];
const GROUPS = ['daily', 'setup', 'other'];
// Phones: what is done every day sits in the bottom bar. For a teacher that is everything (Today leads to the health
// follow-ups, the picture above to "Me"); the office has the rest under "More".
const TABS = 4;

const isActive = (pathname, to) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`));

// One page of the menu. The coloured pill behind the open one grows from its middle.
const MenuLink = styled(Link)(({ theme: th }) => ({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: 14,
  minHeight: 46,
  padding: '4px 18px',
  borderRadius: 24,
  color: th.md.onSurfaceVariant,
  fontWeight: 600,
  lineHeight: 1.25,
  textDecoration: 'none',
  isolation: 'isolate',
  WebkitTapHighlightColor: 'transparent',
  '&:hover': { backgroundColor: th.palette.action.hover },
  '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: -3 },
  '&[aria-current]': { color: th.md.onPrimary },
  '&::before': {
    content: '""',
    position: 'absolute',
    inset: 0,
    zIndex: -1,
    borderRadius: 24,
    backgroundColor: th.md.primary,
    transform: 'scaleX(.4)',
    opacity: 0,
    transition: `transform ${SPRING.fast}, opacity ${SPRING.fade}`,
  },
  '&[aria-current]::before': { transform: 'none', opacity: 1 },
}));

function SideMenu({ items, pathname }) {
  const { t } = useTranslation();
  return (
    <Box component="nav" aria-label={t('common.menu')} sx={{ px: 1.5, pb: 1, display: 'grid' }}>
      {GROUPS.map((g) => {
        const list = items.filter((n) => n.group === g);
        if (!list.length) return null;
        return (
          <Fragment key={g}>
            <Typography sx={{ px: 2.25, pt: 1.25, pb: 0.25, fontWeight: 600, fontSize: '0.92rem', color: 'text.secondary' }}>{t(`nav.groups.${g}`)}</Typography>
            {list.map((n) => {
              const Icon = I[n.icon];
              return (
                <MenuLink key={n.to} to={n.to} aria-current={isActive(pathname, n.to) ? 'page' : undefined}>
                  <Icon />
                  {t(`nav.${n.key}`)}
                </MenuLink>
              );
            })}
          </Fragment>
        );
      })}
    </Box>
  );
}

// The menu at the lower edge of a phone: the picture of the open page stands on a pill that grows from its middle.
const Bar = styled('nav')(({ theme: th }) => ({
  position: 'fixed',
  insetInline: 0,
  bottom: 0,
  zIndex: 10,
  display: 'flex',
  height: NAV_SPACE,
  padding: '0 4px env(safe-area-inset-bottom, 0px)',
  boxSizing: 'border-box',
  backgroundColor: th.md.surface,
  ...(th.md.strong && { borderTop: `2px solid ${th.md.outline}` }),
  '& > *': {
    flex: '1 1 0',
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    padding: 0,
    border: 0,
    background: 'none',
    font: 'inherit',
    fontSize: 'min(0.8rem, 3.6vw)', // five words beside each other, also with large letters
    whiteSpace: 'nowrap',
    fontWeight: 600,
    lineHeight: 1.15,
    textAlign: 'center',
    textDecoration: 'none',
    color: th.md.onSurfaceVariant,
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: -4, borderRadius: 16 },
  },
  '& i': { position: 'relative', display: 'grid', placeItems: 'center', width: 60, height: 34, isolation: 'isolate' },
  '& i::before': {
    content: '""',
    position: 'absolute',
    inset: 0,
    zIndex: -1,
    borderRadius: 17,
    backgroundColor: th.md.primary,
    transform: 'scaleX(.3)',
    opacity: 0,
    transition: `transform ${SPRING.fast}, opacity ${SPRING.fade}`,
  },
  '& [data-on]': { color: th.md.primary },
  '& [data-on] i': { color: th.md.onPrimary },
  '& [data-on] i::before': { transform: 'none', opacity: 1 },
}));

// "More" on phones: every other screen on one list, two taps at most.
function MoreSheet({ open, onClose, items, pathname }) {
  const { t } = useTranslation();
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: { sx: { bgcolor: 'background.default', borderRadius: '28px 28px 0 0', maxHeight: '88vh', pb: 'calc(16px + env(safe-area-inset-bottom, 0px))' } },
      }}
    >
      <Typography variant="h2" sx={{ px: 2.5, pt: 2.5, pb: 1.25 }}>
        {t('nav.more')}
      </Typography>
      <Box component="nav" aria-label={t('nav.more')} sx={{ px: 2 }}>
        <Rows sx={{ '& .row': { minHeight: 56 }, '& [aria-current]': { bgcolor: 'primary.light' } }}>
          {items.map((n) => (
            <Row key={n.to} to={n.to} icon={n.icon} title={t(`nav.${n.key}`)} onClick={onClose} aria-current={isActive(pathname, n.to) ? 'page' : undefined} />
          ))}
        </Rows>
      </Box>
    </Drawer>
  );
}

export default function AppLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const { role, school, me } = useAuth();
  const [more, setMore] = useState(false);
  const { pathname } = useLocation();
  const page = useRef(null);
  useLayoutEffect(() => pageArrived(page.current), [pathname]);
  const notify = useNotify();
  useEffect(() => notify.clear(1000), [pathname, notify]);
  const { count: pending, failed } = useQueue();
  const online = useOnline();
  const items = NAV.filter((n) => n.show(role));
  const teacher = role === 'teacher';
  const tabs = items.filter((n) => n.group === 'daily').slice(0, teacher ? TABS + 1 : TABS);
  const rest = teacher ? [] : items.filter((n) => !tabs.includes(n));
  const moreOpen = !tabs.some((n) => isActive(pathname, n.to)) && rest.some((n) => isActive(pathname, n.to));

  return (
    <Box sx={{ display: 'flex', minHeight: '100%' }}>
      {/* A new page starts at the top; going back returns to where the user was in the list. */}
      <ScrollRestoration />
      {/* For keyboards and screen readers: the first stop jumps over the menus. */}
      <Button
        component="a"
        className="no-print"
        href="#content"
        variant="contained"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('content').focus();
        }}
        sx={{ position: 'fixed', top: 8, left: 8, zIndex: 'tooltip', transform: 'translateY(-200%)', '&:focus': { transform: 'none' } }}
      >
        {t('common.skipToContent')}
      </Button>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{ bgcolor: 'background.default', color: 'text.primary', borderRadius: 0, zIndex: (th) => th.zIndex.drawer + 1 }}
      >
        <Toolbar sx={{ gap: 1.25, minHeight: BAR, px: { xs: 1.5, sm: 2 } }}>
          <Box
            component="img"
            // The school's own logo, once it has one (its address is valid for some hours, a copy without internet longer).
            key={school?.logoUrl}
            src={school?.logoUrl || LOGO}
            onError={(e) => {
              if (!e.currentTarget.src.endsWith(LOGO)) e.currentTarget.src = LOGO;
            }}
            alt=""
            sx={{ height: { xs: 36, sm: 44 }, width: { xs: 36, sm: 44 }, borderRadius: '50%', bgcolor: '#fff', p: '2px', flexShrink: 0, objectFit: 'contain' }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography component="div" noWrap sx={{ fontWeight: 700, fontSize: { xs: '1.05rem', sm: '1.2rem' }, lineHeight: 1.25 }}>
              {school?.name}
            </Typography>
          </Box>
          {(!online || pending > 0) && (
            <I.offline sx={{ color: 'warning.main' }} titleAccess={pending ? t('attendance.pendingSync', { count: pending }) : t('common.offlineShort')} />
          )}
          <IconButton component={Link} to="/me" sx={{ p: 0.5 }}>
            <span className="spoken">{t('nav.me')}</span>
            <Avatar aria-hidden src={me?.thumbUrl || undefined} alt="" sx={{ width: 38, height: 38, fontSize: '0.95rem' }}>
              {initials(me?.name || '')}
            </Avatar>
          </IconButton>
        </Toolbar>
      </AppBar>

      {desktop && (
        <Drawer
          variant="permanent"
          sx={{ width: DRAWER, flexShrink: 0, '& .MuiDrawer-paper': { width: DRAWER, boxSizing: 'border-box', borderRight: 0, bgcolor: 'background.default' } }}
        >
          <Toolbar sx={{ minHeight: BAR }} />
          <SideMenu items={items} pathname={pathname} />
        </Drawer>
      )}

      <Box
        component="main"
        id="content"
        tabIndex={-1}
        sx={{
          outline: 'none',
          flex: 1,
          minWidth: 0,
          overflowX: 'clip', // a page that slides in
          // What sticks to an edge (BottomBar, the bar of the attendance sheet) covers this space at its sides too.
          '--page': { xs: '16px', md: '12px' },
          px: { xs: 2, md: 5 },
          pt: { xs: `${BAR.xs + 8}px`, sm: `${BAR.sm + 16}px` },
          pb: desktop ? 5 : `calc(28px + ${NAV_SPACE})`,
          maxWidth: 1120,
          mx: 'auto',
          width: '100%',
        }}
      >
        {!online && (
          <Alert severity="warning" icon={<I.offline fontSize="inherit" />} sx={{ mb: 2 }}>
            {teacher ? t('common.offline') : t('common.offlineShort')}
          </Alert>
        )}
        {pending > 0 && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {t('attendance.pendingSync', { count: pending })}
          </Alert>
        )}
        {failed.length > 0 && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={dismissFailures}>
            {t('attendance.syncFailed', { count: failed.length })}
            <Box component="ul" sx={{ m: 0, pl: 2 }}>
              {failed.map((f) => (
                <li key={`${f.sectionId}-${f.date}`}>
                  <Link to={`/attendance/${f.sectionId}?date=${f.date}`}>{[f.sectionName, fmtDate(f.date)].filter(Boolean).join(', ')}</Link>:{' '}
                  {t(`errors.${f.code}`, { defaultValue: t('errors.INTERNAL') })}
                </li>
              ))}
            </Box>
          </Alert>
        )}
        <YearBanner />
        <div ref={page}>
          <Outlet />
        </div>
      </Box>

      {!desktop && (
        <>
          <Bar aria-label={t('common.menu')}>
            {tabs.map((n) => {
              const Icon = I[n.icon];
              const on = isActive(pathname, n.to);
              return (
                <Link key={n.key} to={n.to} data-on={on || undefined} aria-current={on ? 'page' : undefined}>
                  <i>
                    <Icon />
                  </i>
                  {t(`nav.${n.key}`)}
                </Link>
              );
            })}
            {rest.length > 0 && (
              <button type="button" aria-haspopup="dialog" data-on={moreOpen || undefined} onClick={() => setMore(true)}>
                <i>
                  <I.more />
                </i>
                {t('nav.more')}
              </button>
            )}
          </Bar>
          <MoreSheet open={more} onClose={() => setMore(false)} items={rest} pathname={pathname} />
        </>
      )}
    </Box>
  );
}
