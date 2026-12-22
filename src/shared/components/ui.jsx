import { Alert, Avatar, Box, Button, CircularProgress, IconButton, Skeleton, Stack, Tooltip, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useIcons } from '../../theme/LookContext';
import { initials } from '../utils/format';
import { STATUS_COLOR } from '../utils/statusColours';
import { can } from '../utils/permissions';
import { useAuth } from '../../app/AuthContext';

// `aside`: something small that stays beside the title, also on a phone (the date of a sheet).
// `tabTitle`: the name of the screen in the browser tab, when the heading is something else (a greeting).
// `lead`: a picture before the title (a child's photo).
export function PageHeader({ title, tabTitle, subtitle, back, actions, aside, help, lead }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const I = useIcons();
  const { key } = useLocation();
  useTitle(tabTitle || (typeof title === 'string' ? title : undefined));
  // Opened from a link or a new tab, there is no page to go back to inside the app.
  const goBack = () => (typeof back === 'string' ? navigate(back) : key === 'default' ? navigate('/') : navigate(-1));
  return (
    <Stack
      direction="row"
      sx={{ columnGap: aside && !lead ? 1 : 1.5, rowGap: 1.5, alignItems: 'center', flexWrap: 'wrap', mb: { xs: aside ? 1.5 : 2, sm: 2.5 } }}
    >
      {back && (
        <IconButton aria-label={t('common.back')} onClick={goBack} edge="start">
          <I.back />
        </IconButton>
      )}
      {lead}
      {/* Title takes the row; actions wrap underneath on narrow phones instead of overlapping it. */}
      <Box sx={{ flex: aside ? '1 1 80px' : '1 1 220px', minWidth: 0 }}>
        <Typography
          variant="h1"
          component="h1"
          // Beside a picture the name gets smaller letters, so that a long one is not cut in the middle of a word.
          sx={{ textWrap: 'balance', overflowWrap: 'anywhere', ...(lead && { fontSize: { xs: 'min(1.35rem, 6.2vw)', sm: '1.7rem' } }) }}
        >
          {title}
        </Typography>
        {subtitle && <Typography sx={{ color: 'text.secondary', mt: 0.25 }}>{subtitle}</Typography>}
      </Box>
      {aside}
      {help && <HelpTip text={help} />}
      {actions && (
        <Stack
          direction="row"
          sx={{ gap: 1, flexWrap: 'wrap', width: { xs: '100%', sm: 'auto' }, '& > .MuiButton-root': { flex: { xs: '1 1 auto', sm: '0 0 auto' } } }}
        >
          {actions}
        </Stack>
      )}
    </Stack>
  );
}

export function HelpTip({ text }) {
  const { t } = useTranslation();
  const I = useIcons();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tooltip title={t('common.help')}>
        <IconButton aria-label={t('common.help')} aria-expanded={open} onClick={() => setOpen((o) => !o)} color={open ? 'primary' : 'default'}>
          <I.help />
        </IconButton>
      </Tooltip>
      {open && (
        <Alert severity="info" onClose={() => setOpen(false)} sx={{ width: '100%', order: 10 }}>
          {text}
        </Alert>
      )}
    </>
  );
}

export const Loading = () => {
  const { t } = useTranslation();
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
      <CircularProgress aria-label={t('common.loading')} />
    </Box>
  );
};

// Placeholder rows while a list loads (feels faster than a spinner on slow networks).
export const ListSkeleton = ({ rows = 5 }) => (
  <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
    {Array.from({ length: rows }, (_, i) => (
      <Stack key={i} direction="row" sx={{ gap: 1.5, alignItems: 'center', minHeight: 60, borderBottom: 1, borderColor: 'divider' }}>
        <Skeleton variant="circular" width={44} height={44} />
        <Box sx={{ flex: 1 }}>
          <Skeleton width="45%" />
          <Skeleton width="30%" />
        </Box>
      </Stack>
    ))}
  </Box>
);

// A new school has no year yet: nothing went wrong, it is the first thing to set up.
function NoYear() {
  const { t } = useTranslation();
  const mine = can(useAuth()?.role, 'years.manage');
  return (
    <EmptyState
      icon="years"
      title={mine ? t('years.none') : t('today.noYear')}
      text={mine ? t('years.noneText') : undefined}
      action={
        mine && (
          <Button variant="contained" component={RouterLink} to="/years">
            {t('nav.years')}
          </Button>
        )
      }
    />
  );
}

export function ErrorState({ error, onRetry }) {
  const { t } = useTranslation();
  if (error?.code === 'NO_ACTIVE_YEAR') return <NoYear />;
  return (
    <Alert
      severity="error"
      action={
        onRetry && (
          <Button color="inherit" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        )
      }
    >
      {t(`errors.${error?.code || 'INTERNAL'}`, { ...error?.params, defaultValue: t('errors.INTERNAL') })}
    </Alert>
  );
}

// Renders loading / error / content for a react-query result. When a refresh fails, what is on screen stays (with
// everything typed into it) and a note says that it may be old.
export function Query({ q, children, loading }) {
  const { t } = useTranslation();
  if (q.data === undefined) return q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : loading || <Loading />;
  return (
    <>
      {q.isError && (
        <Alert
          severity="warning"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" onClick={() => q.refetch()}>
              {t('common.retry')}
            </Button>
          }
        >
          {t('common.staleData')}
        </Alert>
      )}
      {children(q.data)}
    </>
  );
}

// Under a list loaded with useGetPages: how many rows are shown, and a button for the next ones.
export function ShowMore({ q }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(null);
  if (!q.hasNextPage) return null;
  const more = async () => {
    setFailed(null);
    const r = await q.fetchNextPage();
    if (r.isFetchNextPageError) setFailed(r.error);
  };
  return (
    <Stack sx={{ p: 2, gap: 1, alignItems: 'center' }}>
      {failed && <ErrorState error={failed} />}
      <Button variant="outlined" onClick={more} disabled={q.isFetchingNextPage}>
        {q.isFetchingNextPage ? t('common.loading') : t('common.showMore', { shown: q.data.data.length, total: q.data.meta.total })}
      </Button>
    </Stack>
  );
}

// The browser tab and the phone's app switcher show which screen this is.
export function useTitle(title) {
  const { t } = useTranslation();
  const app = t('common.appName');
  useEffect(() => {
    document.title = title ? `${title} | ${app}` : app;
  }, [title, app]);
}

// Nothing here yet: says so, and what to do about it.
export function EmptyState({ title, text, action, icon = 'info' }) {
  const I = useIcons();
  const Icon = I[icon];
  return (
    <Stack sx={{ alignItems: 'center', textAlign: 'center', py: 5, px: 2, color: 'text.secondary', gap: 1 }}>
      <Icon aria-hidden sx={{ fontSize: 44, color: 'primary.main' }} />
      <Typography variant="h3" component="p" sx={{ color: 'text.primary' }}>
        {title}
      </Typography>
      {text && <Typography sx={{ maxWidth: 420 }}>{text}</Typography>}
      {action && <Box sx={{ mt: 1 }}>{action}</Box>}
    </Stack>
  );
}

// A child's day in one word. Colour helps the eye; the word says it.
export function DayWord({ status }) {
  const { t } = useTranslation();
  return (
    <Box component="span" sx={{ fontWeight: 700, color: status ? `${STATUS_COLOR[status]}.main` : 'text.secondary' }}>
      {t(status ? `attendance.status.${status}` : 'attendance.notMarked')}
    </Box>
  );
}

// Traffic-light tone for a percentage: green ≥ 75, amber ≥ 50, red below.
export const percentTone = (p) => (p >= 75 ? 'success' : p >= 50 ? 'warning' : 'error');

// One child (or person) in a list: picture or initials, name, details; the buttons stay beside the name and the details
// get the whole width under them, so a long note does not become a narrow column on a phone.
// `tag`: the one fact that brought the child onto this list ("4 days"), in the colour of `tone`.
export function PersonRow({ name, detail, photo, to, actions, tag, tone = 'error' }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '44px minmax(0, 1fr) auto',
        columnGap: 1.5,
        alignItems: 'center',
        px: 'var(--page, 0px)',
        py: 1,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Avatar
        src={photo || undefined}
        alt=""
        slotProps={{ img: { loading: 'lazy' } }}
        sx={{ width: 44, height: 44, fontSize: '0.95rem', gridRow: '1 / span 2', alignSelf: 'start' }}
      >
        {initials(name)}
      </Avatar>
      <Typography
        component={to ? RouterLink : 'p'}
        to={to}
        sx={{
          fontWeight: 600,
          color: 'text.primary',
          textDecoration: 'none',
          display: 'block',
          py: 0.25,
          overflowWrap: 'anywhere',
          gridColumn: actions ? 'auto' : '2 / -1',
          '&:hover': { textDecoration: to ? 'underline' : 'none' },
        }}
      >
        {name}
      </Typography>
      {actions && <Box sx={{ display: 'flex' }}>{actions}</Box>}
      {(detail || tag) && (
        <Typography
          sx={{ gridColumn: '2 / -1', mt: actions ? -0.75 : 0, fontSize: '0.95rem', lineHeight: 1.35, color: 'text.secondary', overflowWrap: 'anywhere' }}
        >
          {tag && (
            <Box component="span" sx={{ fontWeight: 700, color: `${tone}.main` }}>
              {tag}
              {detail && ', '}
            </Box>
          )}
          {detail}
        </Typography>
      )}
    </Box>
  );
}
