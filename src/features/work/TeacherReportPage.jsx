import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { PageHeader } from '../../shared/components/ui';
import TeacherReport from './TeacherReport';
import useTime from './useTime';

export default function TeacherReportPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { time, query } = useTime();
  const { data } = useGet(time.ask && `/teacher-work/${id}`, time.ask ?? undefined);
  const teacher = data?.data.teacher;
  return (
    <>
      <div className="no-print">
        <PageHeader
          back={`/teacher-work${query}`}
          title={teacher?.name ?? t('nav.teacherWork')}
          subtitle={teacher?.assignments.map((a) => (a.subject ? `${a.subject}, ${a.class}` : a.class)).join('; ')}
          help={t('help.teacherWork')}
        />
      </div>
      <TeacherReport userId={id} />
    </>
  );
}
