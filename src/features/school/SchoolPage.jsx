import { useSearchParams } from 'react-router';
import { Tab, Tabs } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { can } from '../../shared/utils/permissions';
import { PageHeader, Query } from '../../shared/components/ui';
import LookPicker from './LookPicker';
import SchoolForm from './SchoolForm';
import TrustSchools from './TrustSchools';

export default function SchoolPage() {
  const { t } = useTranslation();
  const { role } = useAuth();
  const [params, setParams] = useSearchParams();
  const tabs = ['school', 'look', ...(can(role, 'org.manage') ? ['organization'] : [])];
  const tab = tabs.includes(params.get('tab')) ? params.get('tab') : 'school';
  const q = useGet('/school');
  return (
    <>
      <PageHeader title={t('nav.school')} icon="school" />
      <Tabs
        value={tab}
        onChange={(_, v) => setParams({ tab: v }, { replace: true })}
        variant="scrollable"
        scrollButtons={false}
        sx={{ mb: 2, borderBottom: 1, borderColor: 'divider', '& .MuiTab-root': { minWidth: 0, px: { xs: 1.25, sm: 2 } } }}
      >
        {tabs.map((k) => (
          <Tab key={k} value={k} label={t(`school.tabs.${k}`)} />
        ))}
      </Tabs>
      {tab === 'school' && <Query q={q}>{({ data }) => <SchoolForm key={data.id} school={data} />}</Query>}
      {tab === 'look' && <Query q={q}>{({ data }) => <LookPicker school={data} />}</Query>}
      {tab === 'organization' && <TrustSchools />}
    </>
  );
}
