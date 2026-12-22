import { useLocation, useNavigate } from 'react-router';
import { Alert, Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { discardUnsaved, useMayLeave } from '../shared/hooks/useUnsaved';
import { useYear } from './YearContext';

// Shown on every screen while another year than the current one is open, with the way back. A class or subject belongs to
// one year, so its page is left with that year; the page of a child stays.
export default function YearBanner() {
  const { t } = useTranslation();
  const { isPast, readOnly, selected, current, setYear } = useYear();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const mayLeave = useMayLeave();
  if (!isPast) return null;
  const text = selected.status === 'planned' ? 'year.viewingPlanned' : readOnly ? 'year.viewing' : 'year.viewingUnlocked';
  const back = async () => {
    if (!(await mayLeave())) return;
    const [, list] = pathname.match(/^(\/attendance|\/syllabus)\/(?:\d|subjects)/) || [];
    const params = new URLSearchParams(search);
    if (list || params.has('sectionId')) {
      params.delete('sectionId');
      discardUnsaved();
      navigate(list || { pathname, search: params.toString() }, { replace: true });
    }
    setYear(null);
  };
  return (
    <Alert severity="warning" sx={{ mb: 2, position: 'sticky', top: { xs: 64, sm: 72 }, zIndex: 5, '& .MuiAlert-message': { flex: 1 } }}>
      {/* On a phone the button goes under the text instead of squeezing it. */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ flex: '1 1 220px' }}>{t(text, { name: selected.name })}</Box>
        {current && (
          <Button color="inherit" variant="outlined" size="small" onClick={back}>
            {t('year.backToCurrent', { name: current.name })}
          </Button>
        )}
      </Box>
    </Alert>
  );
}
