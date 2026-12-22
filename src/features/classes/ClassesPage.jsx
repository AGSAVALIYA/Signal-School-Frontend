import { useSearchParams } from 'react-router';
import { Tab, Tabs } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../shared/components/ui';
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
      <PageHeader icon="classes" title={t('nav.classesSubjects')} />
      <Tabs
        value={tab}
        onChange={(_, v) => open(v)}
        sx={{ mb: 2, borderBottom: 1, borderColor: 'divider', '& .MuiTab-root': { minWidth: 0, px: { xs: 1.25, sm: 2 } } }}
        variant="scrollable"
        scrollButtons={false}
      >
        {TABS.map((k) => (
          <Tab key={k} value={k} label={t(`classes.tabs.${k}`)} />
        ))}
      </Tabs>
      {tab === 'sections' && <SectionsTab onOpenGrades={() => open('grades')} />}
      {tab === 'grades' && <GradesTab />}
      {tab === 'activities' && <ActivitiesTab />}
    </>
  );
}
