import { useLayoutEffect, useRef, useState } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import {
  Alert,
  AppBar,
  Avatar,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Toolbar,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useAuth } from './AuthContext';
import { can, isStaff } from '../shared/utils/permissions';
import YearBanner from './YearBanner';
import { dismissFailures, useQueue } from '../features/attendance/offlineQueue';
import { fmtDate, initials } from '../shared/utils/format';
import useOnline from '../shared/hooks/useOnline';
import { useIcons } from '../theme/LookContext';
import { pageArrived } from '../shared/motion/motion';
import { Row, Rows } from '../shared/components/register';

const DRAWER = 256;
const BAR = { xs: 56, sm: 64 };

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

// Side-menu item styled by the look: a filled pill, a bar on the left, or a solid tab.
function navItemSx(theme) {
  const { nav } = theme.look;
  const p = theme.palette.primary;
  const base = { minHeight: 48, my: 0.25, mx: nav === 'pill' ? 1 : 0, borderRadius: nav === 'pill' ? 999 : 0 };
  const selected = {
    pill: { bgcolor: p.light, color: p.dark, '& .MuiListItemIcon-root': { color: p.main } },
    bar: {
      bgcolor: alpha(p.main, 0.08),
      color: p.dark,
      boxShadow: `inset 4px 0 0 ${p.main}`,
      '& .MuiListItemIcon-root': { color: p.main },
    },
    tab: { bgcolor: p.main, color: p.contrastText, '& .MuiListItemIcon-root': { color: p.contrastText } },
  }[nav];
  return { ...base, '&.Mui-selected, &.Mui-selected:hover': selected, '& .MuiListItemText-primary': { fontWeight: 600 } };
}

function SideMenu({ items, pathname, onPick }) {
  const { t } = useTranslation();
  const I = useIcons();
  const theme = useTheme();
  const sx = navItemSx(theme);
  return (
    <Box component="nav" aria-label={t('common.menu')} sx={{ py: 1 }}>
      {GROUPS.map((g) => {
        const list = items.filter((n) => n.group === g);
        if (!list.length) return null;
        return (
          <List
            key={g}
            component="div"
            dense
            subheader={
              <ListSubheader
                component="div"
                disableSticky
                sx={{
                  bgcolor: 'transparent',
                  lineHeight: '32px',
                  mt: 1,
                  fontWeight: 600,
                  fontSize: '0.92rem',
                }}
              >
                {t(`nav.groups.${g}`)}
              </ListSubheader>
            }
          >
            {list.map((n) => {
              const Icon = I[n.icon];
              return (
                <ListItemButton key={n.to} component={Link} to={n.to} selected={isActive(pathname, n.to)} onClick={onPick} sx={sx}>
                  <ListItemIcon>
                    <Icon />
                  </ListItemIcon>
                  <ListItemText primary={t(`nav.${n.key}`)} />
                </ListItemButton>
              );
            })}
          </List>
        );
      })}
    </Box>
  );
}

// "More" on phones: every other screen on one list, two taps at most.
function MoreSheet({ open, onClose, items, pathname }) {
  const { t } = useTranslation();
  const { look } = useTheme();
  const corner = `${Math.min(look.radius + 4, 20)}px`;
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: { sx: { borderTopLeftRadius: corner, borderTopRightRadius: corner, maxHeight: '88vh', pb: 'calc(8px + env(safe-area-inset-bottom, 0px))' } },
      }}
    >
      <Typography variant="h2" sx={{ px: 2, pt: 2, pb: 1 }}>
        {t('nav.more')}
      </Typography>
      <Box component="nav" aria-label={t('nav.more')} sx={{ '--page': '16px', px: 2 }}>
        <Rows sx={{ '& .row': { minHeight: 52 }, '& [aria-current]': { bgcolor: 'primary.light' } }}>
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
  const I = useIcons();
  const { look } = theme;
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const { role, school, me } = useAuth();
  const [more, setMore] = useState(false);
  const { pathname } = useLocation();
  const page = useRef(null);
  useLayoutEffect(() => pageArrived(page.current), [pathname]);
  const { count: pending, failed } = useQueue();
  const online = useOnline();
  const items = NAV.filter((n) => n.show(role));
  const teacher = role === 'teacher';
  const tabs = items.filter((n) => n.group === 'daily').slice(0, teacher ? TABS + 1 : TABS);
  const rest = teacher ? [] : items.filter((n) => !tabs.includes(n));
  const tabValue = tabs.find((n) => isActive(pathname, n.to))?.key || (rest.some((n) => isActive(pathname, n.to)) ? 'more' : false);
  const stripe = look.bar.stripe ? 4 : 0;
  const onBar = look.bar.fg;

  return (
    <Box sx={{ display: 'flex', minHeight: '100%' }}>
      {/* A new page starts at the top; going back returns to where the user was in the list. */}
      <ScrollRestoration />
      {/* For keyboards and screen readers: the first stop jumps over the menus. */}
      <Button
        component="a"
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
        sx={{
          background: look.bar.bg,
          color: onBar,
          borderBottom: look.bar.stripe ? 0 : 1,
          borderColor: 'divider',
          zIndex: (th) => th.zIndex.drawer + 1,
          '&::after': look.bar.stripe ? { content: '""', display: 'block', height: stripe, background: look.bar.stripe } : undefined,
        }}
      >
        <Toolbar sx={{ gap: 1.25, minHeight: BAR, px: { xs: 1.5, sm: 2 } }}>
          <Box
            component="img"
            src="/sslogo.png"
            alt=""
            sx={{ height: { xs: 36, sm: 44 }, width: { xs: 36, sm: 44 }, borderRadius: '50%', bgcolor: '#fff', p: '2px', flexShrink: 0, objectFit: 'contain' }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              component="div"
              noWrap
              sx={{ fontFamily: look.headingFont, fontWeight: 700, fontSize: { xs: '1.02rem', sm: '1.15rem' }, lineHeight: 1.2 }}
            >
              {school?.name}
            </Typography>
          </Box>
          {(!online || pending > 0) && (
            <I.offline
              sx={{ color: look.bar.bg === '#FFFFFF' ? 'warning.main' : 'inherit' }}
              titleAccess={pending ? t('attendance.pendingSync', { count: pending }) : t('common.offlineShort')}
            />
          )}
          <IconButton component={Link} to="/me" aria-label={t('nav.me')} sx={{ p: 0.5 }}>
            <Avatar src={me?.thumbUrl || undefined} alt="" sx={{ width: 36, height: 36, fontSize: '0.95rem', border: `2px solid ${alpha(onBar, 0.35)}` }}>
              {initials(me?.name || '')}
            </Avatar>
          </IconButton>
        </Toolbar>
      </AppBar>

      {desktop && (
        <Drawer
          variant="permanent"
          sx={{
            width: DRAWER,
            flexShrink: 0,
            '& .MuiDrawer-paper': { width: DRAWER, boxSizing: 'border-box', borderRight: 1, borderColor: 'divider', bgcolor: 'background.paper' },
          }}
        >
          <Toolbar sx={{ minHeight: BAR }} />
          <Box sx={{ height: stripe }} />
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
          // Rows run into this space, on a phone to the edge of the screen (shared/components/LongList).
          '--page': { xs: '16px', md: '12px' },
          px: { xs: 2, md: 5 },
          pt: { xs: `${BAR.xs + stripe + 16}px`, sm: `${BAR.sm + stripe + 24}px` },
          pb: desktop ? 5 : 'calc(96px + env(safe-area-inset-bottom, 0px))',
          maxWidth: 1120,
          mx: 'auto',
          width: '100%',
        }}
      >
        {!online && (
          <Alert severity="warning" icon={<I.offline fontSize="inherit" />} sx={{ mb: 2 }}>
            {can(role, 'attendance.write') ? t('common.offline') : t('common.offlineShort')}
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
          <BottomNavigation
            component="nav"
            aria-label={t('common.menu')}
            showLabels
            value={tabValue}
            sx={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              height: 'calc(68px + env(safe-area-inset-bottom, 0px))',
              pb: 'env(safe-area-inset-bottom, 0px)',
              borderTop: look.bold ? '2px solid #000' : 1,
              borderColor: 'divider',
              zIndex: 10,
              // The line over the open screen grows from its middle.
              '& a, & button': { position: 'relative' },
              '& a::before, & button::before': {
                content: '""',
                position: 'absolute',
                top: -1,
                left: 0,
                right: 0,
                height: 3,
                bgcolor: 'primary.main',
                transform: 'scaleX(0)',
                transition: 'transform .22s cubic-bezier(.2, 0, 0, 1)',
              },
              '& .Mui-selected::before': { transform: 'none' },
            }}
          >
            {tabs.map((n) => {
              const Icon = I[n.icon];
              return <BottomNavigationAction key={n.key} value={n.key} label={t(`nav.${n.key}`)} icon={<Icon />} component={Link} to={n.to} />;
            })}
            {rest.length > 0 && (
              <BottomNavigationAction value="more" label={t('nav.more')} aria-haspopup="dialog" icon={<I.more />} onClick={() => setMore(true)} />
            )}
          </BottomNavigation>
          <MoreSheet open={more} onClose={() => setMore(false)} items={rest} pathname={pathname} />
        </>
      )}
    </Box>
  );
}
