import { Link as RouterLink } from 'react-router';
import { Button, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { Query } from '../../shared/components/ui';
import { I } from '../../theme/icons';
import FinalReport from './FinalReport';

// All terms of a child together, also with what is written but not saved yet.
export default function FinalTab({ studentId, answers, changed }) {
  const { t } = useTranslation();
  const q = useGet(`/report-cards/${studentId}`, { term: 'YEAR' });
  return (
    <Stack sx={{ gap: 2 }}>
      <Button
        variant="tonal"
        startIcon={<I.print />}
        component={RouterLink}
        to={`/report-card/${studentId}?kind=final`}
        disabled={changed}
        sx={{ alignSelf: 'flex-start' }}
      >
        {t('common.print')}
      </Button>
      <Query q={q}>{({ data }) => <FinalReport data={{ ...data, answers }} />}</Query>
    </Stack>
  );
}
