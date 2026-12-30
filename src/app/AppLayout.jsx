import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { Alert, AppBar, Avatar, Box, Button, Drawer, IconButton, Toolbar } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useAuth } from './AuthContext';
import YearBanner from './YearBanner';
import { dismissFailures, useQueue } from '../features/attendance/offlineQueue';
import { fmtDate, initials } from '../shared/utils/format';
import useOnline from '../shared/hooks/useOnline';
import useDesktop from '../shared/hooks/useDesktop';
import useFound from '../shared/hooks/useFound';
import { I, Line } from '../theme/icons';
import { layer } from '../theme/theme';
import { pageArrived } from '../shared/motion/motion';
import { SPRING } from '../shared/motion/springs';
import { NAV_SPACE } from '../shared/utils/layout';
import { useNotify } from '../shared/hooks/useNotify';
import { NAV, isActive } from './nav';
import SideMenu, { RAIL, WIDE, useSmallMenu } from './SideMenu';
import MoreSheet from './MoreSheet';
import SchoolName from './SchoolName';
import { session } from '../api/session';
import { forgetRecent } from './search/recent';

const loadSearch = () => import('./SearchDialog');
const LOGO = '/sslogo.png';
const KEYS = /Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
const BAR = { xs: 60, sm: 68 };
// Phones: what is done every day sits in the bottom bar. For a teacher that is everything (Today leads to the health
// follow-ups, the picture above to "Me"); the office has the rest under "More".
const TABS = 4;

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
  '& i': { position: 'relative', display: 'grid', placeItems: 'center', width: 64, height: 34, isolation: 'isolate' },
  '& i::before': {
    content: '""',
    position: 'absolute',
    inset: 0,
    zIndex: -1,
    borderRadius: 17,
    backgroundColor: th.md.strong ? th.md.primary : th.md.primaryContainer,
    transform: 'scaleX(.3)',
    opacity: 0,
    transition: `transform ${SPRING.fast}, opacity ${SPRING.fade}`,
  },
  '& [data-on]': { color: th.md.onPrimaryContainer, fontWeight: 700 },
  '& [data-on] i': { color: th.md.strong ? th.md.onPrimary : th.md.onPrimaryContainer },
  '& [data-on] i::before': { transform: 'none', opacity: 1 },
}));

// The way to any child, teacher or page from everywhere, on a computer (also Ctrl and K). It looks like the field it opens.
const SearchPill = styled('button')(({ theme: th }) => ({
  ...layer,
  '--layer': th.md.primary,
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  flex: '0 1 460px',
  minWidth: 0,
  height: 48,
  padding: '0 10px 0 18px',
  border: th.md.strong ? `2px solid ${th.md.outline}` : 0,
  borderRadius: 24,
  font: 'inherit',
  textAlign: 'start',
  color: th.md.onSurfaceVariant,
  backgroundColor: th.md.surface,
  cursor: 'pointer',
  '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: 2 },
  '& span': { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  '& kbd': { font: 'inherit', fontSize: '0.88rem', padding: '3px 10px', borderRadius: 14, backgroundColor: th.md.surfaceHigh },
}));

export default function AppLayout() {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const { role, school, me } = useAuth();
  const [more, setMore] = useState(false);
  const [small, setSmall] = useSmallMenu();
  const { pathname } = useLocation();
  const page = useRef(null);
  useLayoutEffect(() => pageArrived(page.current), [pathname]);
  const notify = useNotify();
  useEffect(() => notify.clear(1000), [pathname, notify]);
  useFound();
  // Not with React.lazy, which would keep the first tap waiting for a third of a second.
  const [SearchDialog, setSearch] = useState(null);
  const search = useCallback(
    () =>
      loadSearch().then(
        (m) => setSearch(() => m.default),
        () => notify.error({ code: 'NETWORK' }),
      ),
    [notify],
  );
  useLayoutEffect(() => {
    // Ctrl and K, or "/" where nobody is writing. Not over an open dialog, whose form would be left by it.
    const keys = (e) => {
      const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.('input, textarea, select, [contenteditable]');
      if (!slash && !((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) return;
      e.preventDefault(); // some browsers search the web with it
      if (!document.querySelector('.MuiModal-root:not([aria-hidden=true])')) search();
    };
    window.addEventListener('keydown', keys);
    // There when it is asked for: the first letters are typed at once.
    const soon = setTimeout(() => loadSearch().catch(() => {}), 2500);
    return () => {
      window.removeEventListener('keydown', keys);
      clearTimeout(soon);
    };
  }, [search]);
  useEffect(() => () => void (session.get().accessToken || forgetRecent()), []); // logged out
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
          {desktop && (
            <IconButton aria-label={t('common.menu')} aria-expanded={!small} onClick={() => setSmall(!small)}>
              {small ? <I.menu /> : <I.menuOpen />}
            </IconButton>
          )}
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
          <SchoolName />
          {desktop && (
            <>
              <SearchPill type="button" aria-haspopup="dialog" onClick={search}>
                <I.search />
                <span>{t('search.open')}</span>
                <kbd aria-hidden>{KEYS}</kbd>
              </SearchPill>
              <Box sx={{ flex: '1 1 0' }} />
            </>
          )}
          {(!online || pending > 0) && (
            <I.offline sx={{ color: 'warning.main' }} titleAccess={pending ? t('attendance.pendingSync', { count: pending }) : t('common.offlineShort')} />
          )}
          {!desktop && (
            <IconButton aria-label={t('search.open')} aria-haspopup="dialog" onClick={search}>
              <I.search />
            </IconButton>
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
          sx={{
            width: small ? RAIL : WIDE,
            flexShrink: 0,
            '& .MuiDrawer-paper': {
              width: small ? RAIL : WIDE,
              boxSizing: 'border-box',
              borderRight: 0,
              bgcolor: 'background.default',
              scrollbarWidth: 'thin',
            },
          }}
        >
          <Toolbar sx={{ minHeight: BAR }} />
          <SideMenu items={items} pathname={pathname} small={small} />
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
          px: { xs: 2, md: 4 },
          pt: { xs: `${BAR.xs + 8}px`, sm: `${BAR.sm + 16}px` },
          pb: desktop ? 5 : `calc(28px + ${NAV_SPACE})`,
          maxWidth: 1240,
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
              const on = isActive(pathname, n.to);
              const Icon = (on ? I : Line)[n.icon];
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
                <i>{moreOpen ? <I.more /> : <Line.more />}</i>
                {t('nav.more')}
              </button>
            )}
          </Bar>
          <MoreSheet open={more} onClose={() => setMore(false)} items={rest} pathname={pathname} />
        </>
      )}
      {SearchDialog && <SearchDialog onClose={() => setSearch(null)} />}
    </Box>
  );
}
