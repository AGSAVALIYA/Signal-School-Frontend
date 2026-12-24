import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../shared/components/ui';
import Segments from '../../shared/components/Segments';
import SectionsTab from './SectionsTab';
import GradesTab from './GradesTab';
import ActivitiesTab from './ActivitiesTab';

const TABS = ['sections', 'grades', 'activities'];

export default function ClassesPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'sections';
  const open = (v) => setParams({ tab: v }, { replace: true });
  return (
    <>
      <PageHeader title={t('nav.classesSubjects')} />
      <Segments
        aria-label={t('nav.classesSubjects')}
        value={tab}
        onChange={open}
        items={TABS.map((k) => ({ value: k, label: t(`classes.tabs.${k}`) }))}
        sx={{ mb: 2.5 }}
      />
      {tab === 'sections' && <SectionsTab onOpenGrades={() => open('grades')} />}
      {tab === 'grades' && <GradesTab />}
      {tab === 'activities' && <ActivitiesTab />}
    </>
  );
}
