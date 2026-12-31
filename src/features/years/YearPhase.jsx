import { Link as RouterLink } from 'react-router';
import { Alert } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { Badge, Hero, HeroButton } from '../../shared/components/cards';
import { Row, Rows } from '../../shared/components/pieces';
import { can } from '../../shared/utils/permissions';
import { fmtDate } from '../../shared/utils/format';
import { I } from '../../theme/icons';

// Between two academic years there is no attendance to take: says so instead of asking for it, and tells the principal to
// prepare the new year when nobody has. Nothing on a normal school day.
export function YearPhase() {
  const { t } = useTranslation();
  const { access } = useAuth();
  const { phase, current, next, isPast } = useYear();
  if (isPast || !phase || phase === 'running') return null;
  if (phase === 'before') return <Alert severity="info">{t('year.before', { name: current.name, date: fmtDate(current.startDate) })}</Alert>;
  const ended = t('year.ended', { name: current.name, date: fmtDate(current.endDate) });
  if (next)
    return (
      <Alert severity="info">
        {ended} {t('year.nextStarts', { name: next.name, date: fmtDate(next.startDate) })}
      </Alert>
    );
  if (!can(access, 'years.manage'))
    return (
      <Alert severity="info">
        {ended} {t('year.nextMissing')}
      </Alert>
    );
  return (
    <Hero title={t('year.prepareTitle')} titleSize="1.7rem" note={ended} badge={<Badge icon="years" size="5rem" />}>
      <HeroButton component={RouterLink} to="/years/new" startIcon={<I.rollover />}>
        {t('years.startNew')}
      </HeroButton>
    </Hero>
  );
}

// The first weeks of a new year: last year's results can still be entered, and this is the way there.
export function LastYearMarks({ onOpen }) {
  const { t } = useTranslation();
  const { finishing, isPast, setYear } = useYear();
  if (!finishing || isPast) return null;
  return (
    <Rows sx={{ mb: 2 }}>
      <Row
        icon="years"
        onClick={() => {
          onOpen?.();
          setYear(finishing.id);
        }}
        title={t('marks.lastYear', { name: finishing.name })}
        detail={t('marks.lastYearUntil', { date: fmtDate(finishing.unlockedUntil) })}
      />
    </Rows>
  );
}
