import { Alert, Avatar, Box, Button, Card, Chip, CircularProgress, IconButton, Skeleton, Stack, Tooltip, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useYear } from '../../app/YearContext';
import { useIcons } from '../../theme/LookContext';
import { initials } from '../utils/format';
import { statusColours } from '../utils/statusColours';

// A look's icon in a tinted tile, for empty screens. (Not beside every title and number: many small pictures
// on one screen make it harder to find the one thing to do.)
export function IconTile({ name, tone = 'primary', size = 40, sx }) {
  const I = useIcons();
  const theme = useTheme();
  const Icon = I[name];
  const c = theme.palette[tone] || theme.palette.primary;
  const bold = theme.look?.surface === 'bold';
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        borderRadius: theme.look?.buttonRadius === 999 ? '30%' : `${Math.min(theme.look?.radius ?? 10, 12)}px`,
        bgcolor: bold ? '#fff' : alpha(c.main, 0.12),
        color: c.main,
        border: bold ? '2px solid #000' : 0,
        '& svg': { fontSize: size * 0.55 },
        ...sx,
      }}
    >
      {Icon && <Icon />}
    </Box>
  );
}

// `aside`: something small that stays beside the title, also on a phone (the date of a sheet).
// `tabTitle`: the name of the screen in the browser tab, when the heading is something else (a greeting).
export function PageHeader({ title, tabTitle, subtitle, back, actions, aside, help }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const I = useIcons();
  const { key } = useLocation();
  useTitle(tabTitle || (typeof title === 'string' ? title : undefined));
  // Opened from a link or a new tab, there is no page to go back to inside the app.
  const goBack = () => (typeof back === 'string' ? navigate(back) : key === 'default' ? navigate('/') : navigate(-1));
  return (
    <Stack direction="row" sx={{ columnGap: aside ? 1 : 1.5, rowGap: 1.5, alignItems: 'center', flexWrap: 'wrap', mb: { xs: aside ? 1.5 : 2, sm: 3 } }}>
      {back && (
        <IconButton aria-label={t('common.back')} onClick={goBack} edge="start">
          <I.back />
        </IconButton>
      )}
      {/* Title takes the row; actions wrap underneath on narrow phones instead of overlapping it. */}
      <Box sx={{ flex: aside ? '1 1 80px' : '1 1 220px', minWidth: 0 }}>
        <Typography variant="h1" component="h1" sx={{ textWrap: 'balance', overflowWrap: 'anywhere' }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.25 }}>
            {subtitle}
          </Typography>
        )}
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

// Section heading inside a page, with an optional action on the right.
export function SectionTitle({ children, action }) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 1.5 }}>
      <Typography variant="h2" sx={{ flex: 1, minWidth: 0 }}>
        {children}
      </Typography>
      {action}
    </Stack>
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
  <Card>
    {Array.from({ length: rows }, (_, i) => (
      <Stack key={i} direction="row" sx={{ gap: 2, alignItems: 'center', p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Skeleton variant="circular" width={40} height={40} />
        <Box sx={{ flex: 1 }}>
          <Skeleton width="45%" />
          <Skeleton width="30%" />
        </Box>
      </Stack>
    ))}
  </Card>
);

export function ErrorState({ error, onRetry }) {
  const { t } = useTranslation();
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
    document.title = title ? `${title} · ${app}` : app;
  }, [title, app]);
}

export function EmptyState({ title, text, action, icon = 'info' }) {
  return (
    <Stack sx={{ alignItems: 'center', textAlign: 'center', py: 5, px: 2, color: 'text.secondary', gap: 1 }}>
      <IconTile name={icon} size={64} sx={{ mb: 1 }} />
      <Typography variant="h3" component="p" sx={{ color: 'text.primary' }}>
        {title}
      </Typography>
      {text && <Typography sx={{ maxWidth: 420 }}>{text}</Typography>}
      {action && <Box sx={{ mt: 1 }}>{action}</Box>}
    </Stack>
  );
}

// Status shown with colour AND a letter, so it never relies on colour alone.
export function StatusChip({ status, size = 'small' }) {
  const { t } = useTranslation();
  if (!status) return <Chip size={size} variant="outlined" label={t('attendance.notMarked')} />;
  return (
    <Chip
      size={size}
      sx={(th) => ({ bgcolor: statusColours(th, status).bg, color: statusColours(th, status).text })}
      label={`${t(`attendance.short.${status}`)} · ${t(`attendance.status.${status}`)}`}
    />
  );
}

export function YearBanner() {
  const { t } = useTranslation();
  const { isPast, selected, current, setYear } = useYear() || {};
  if (!isPast || !selected) return null;
  return (
    <Alert severity="warning" sx={{ mb: 2, position: 'sticky', top: { xs: 64, sm: 72 }, zIndex: 5, '& .MuiAlert-message': { flex: 1 } }}>
      {/* On a phone the button goes under the text instead of squeezing it. */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ flex: '1 1 220px' }}>{t('year.viewing', { name: selected.name })}</Box>
        {current && (
          <Button color="inherit" variant="outlined" size="small" onClick={() => setYear(null)}>
            {t('year.backToCurrent', { name: current.name })}
          </Button>
        )}
      </Box>
    </Alert>
  );
}

// A number with its meaning. `tone` colours the value (with the label it never relies on colour alone). The number stands
// above its label, but is read out after it: "Students, 155".
export function Stat({ label, value, tone, hint }) {
  return (
    <Card sx={{ px: { xs: 1.5, sm: 2 }, py: 1.5, minWidth: 0, height: '100%', display: 'flex', flexDirection: 'column-reverse', justifyContent: 'flex-end' }}>
      <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.3, overflowWrap: 'anywhere' }}>
        {label} {hint && <span style={{ whiteSpace: 'nowrap' }}>({hint})</span>}
      </Typography>
      <Typography
        variant="h2"
        component="p"
        sx={{ color: tone ? `${tone}.main` : 'text.primary', fontVariantNumeric: 'tabular-nums', fontSize: '1.6rem', lineHeight: 1.25 }}
      >
        {value ?? '–'}
      </Typography>
    </Card>
  );
}

// Grid of Stat cards that fits 2 per row on a 360 px phone.
export const StatGrid = ({ children }) => (
  <Box sx={{ display: 'grid', gap: { xs: 1.5, sm: 2 }, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(auto-fit, minmax(170px, 1fr))' } }}>
    {children}
  </Box>
);

// Traffic-light tone for a percentage: green ≥ 75, amber ≥ 50, red below.
export const percentTone = (p) => (p >= 75 ? 'success' : p >= 50 ? 'warning' : 'error');

export function ProgressBar({ percent, label, tone }) {
  const { t } = useTranslation();
  return (
    <Box
      sx={{ height: 10, borderRadius: 5, bgcolor: 'action.hover', overflow: 'hidden' }}
      role="progressbar"
      aria-label={label || t('common.percentDone', { percent })}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <Box
        sx={{
          height: '100%',
          borderRadius: 5,
          bgcolor: `${tone || (percent >= 100 ? 'success' : 'primary')}.main`,
          // Slides in from the left, which the phone can do without measuring the page again.
          transform: `translateX(${Math.min(percent, 100) - 100}%)`,
          transition: 'transform .3s cubic-bezier(.2, 0, 0, 1)',
        }}
      />
    </Box>
  );
}

// One child (or person) in a list: picture or initials, name, details; the buttons stay beside the name and the details
// get the whole width under them, so a long note does not become a narrow column on a phone.
export function PersonRow({ name, detail, photo, to, actions, badge }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '40px minmax(0, 1fr) auto',
        columnGap: 1.5,
        alignItems: 'center',
        py: 1.25,
        borderBottom: 1,
        borderColor: 'divider',
        '&:last-of-type': { borderBottom: 0 },
      }}
    >
      <Avatar src={photo || undefined} alt="" slotProps={{ img: { loading: 'lazy' } }} sx={{ width: 40, height: 40, fontSize: '0.95rem' }}>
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
          py: 0.5,
          overflowWrap: 'anywhere',
          gridColumn: actions ? 'auto' : '2 / -1',
          '&:hover': { textDecoration: to ? 'underline' : 'none' },
        }}
      >
        {name}
      </Typography>
      {actions && <Box sx={{ display: 'flex' }}>{actions}</Box>}
      {(detail || badge) && (
        <Stack direction="row" sx={{ gap: 0.75, alignItems: 'center', flexWrap: 'wrap', gridColumn: '2 / -1' }}>
          {badge}
          <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
            {detail}
          </Typography>
        </Stack>
      )}
    </Box>
  );
}
