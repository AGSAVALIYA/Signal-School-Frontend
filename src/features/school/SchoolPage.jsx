import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { can } from '../../shared/utils/permissions';
import { PageHeader, Query } from '../../shared/components/ui';
import Segments from '../../shared/components/Segments';
import SchoolLook from '../look/SchoolLook';
import SchoolForm from './SchoolForm';
import TrustSchools from './TrustSchools';

export default function SchoolPage() {
  const { t } = useTranslation();
  const { access } = useAuth();
  const [params, setParams] = useSearchParams();
  const tabs = ['school', 'look', ...(can(access, 'org.manage') ? ['organization'] : [])];
  const tab = tabs.includes(params.get('tab')) ? params.get('tab') : 'school';
  const q = useGet('/school');
  return (
    <>
      <PageHeader title={t('nav.school')} />
      <Segments
        aria-label={t('nav.school')}
        value={tab}
        onChange={(v) => setParams({ tab: v }, { replace: true })}
        items={tabs.map((k) => ({ value: k, label: t(`school.tabs.${k}`) }))}
        sx={{ mb: 2.5 }}
      />
      {tab === 'school' && <Query q={q}>{({ data }) => <SchoolForm key={data.id} school={data} />}</Query>}
      {tab === 'look' && <Query q={q}>{({ data }) => <SchoolLook school={data} />}</Query>}
      {tab === 'organization' && <TrustSchools />}
    </>
  );
}
