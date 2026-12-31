import { useSearchParams } from 'react-router';
import { Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import Segments from '../../shared/components/Segments';
import { EmptyState, PageHeader, Query } from '../../shared/components/ui';
import useAdding from '../../shared/hooks/useAdding';
import { I } from '../../theme/icons';
import Machines, { MachineDialog } from './Machines';
import People from './People';
import Times from './Times';

const TABS = ['times', 'people', 'machines'];
// A machine that has just been added, or still sends its old punches, is looked at more often.
const often = ({ state }) => (state.data?.data.some((x) => !x.connected || x.fetching) ? 6000 : 45000);

// When the staff came and went, from the attendance machine at the door. Nothing here has to do with the attendance of the children.
export default function StaffAttendancePage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [adding, setAdding] = useAdding();
  const q = useGet('/staff-attendance/machines', undefined, { refetchInterval: often });
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'times';
  const show = (to) => setParams(to === 'times' ? {} : { tab: to }, { replace: true, preventScrollReset: true });
  const add = (
    <Button variant="contained" startIcon={<I.add />} onClick={() => setAdding(true)}>
      {t('staffAttendance.addMachine')}
    </Button>
  );
  return (
    <>
      <div className="no-print">
        <PageHeader title={t('nav.staffAttendance')} help={t('help.staffAttendance')} actions={tab === 'machines' && add} />
      </div>
      <Query q={q}>
        {({ data, meta }) =>
          !data.length && !meta.since ? (
            <EmptyState icon="history" title={t('staffAttendance.start')} text={t('staffAttendance.startText')} action={add} />
          ) : (
            <>
              <Segments
                className="no-print"
                aria-label={t('nav.staffAttendance')}
                value={tab}
                onChange={show}
                items={TABS.map((value) => ({
                  value,
                  label: value === 'people' && meta.open ? t('staffAttendance.tabs.peopleOpen', { count: meta.open }) : t(`staffAttendance.tabs.${value}`),
                }))}
                sx={{ mb: 2.5, '@media print': { display: 'none' }, '& button': { px: { xs: 1, sm: 1.75 }, fontSize: { xs: 'min(1rem, 4.2vw)', sm: '1rem' } } }}
              />
              {tab === 'times' && <Times since={meta.since} open={meta.open} onLink={() => show('people')} />}
              {tab === 'people' && <People several={data.length > 1} />}
              {tab === 'machines' && <Machines machines={data} />}
            </>
          )
        }
      </Query>
      {adding && (
        <MachineDialog
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            show('machines');
          }}
        />
      )}
    </>
  );
}
