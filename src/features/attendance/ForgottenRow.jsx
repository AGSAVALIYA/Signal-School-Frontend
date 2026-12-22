import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { Row } from '../../shared/components/register';

// School days of the last week on which nobody took this class's attendance (the server lists those that can still be
// filled in). One day opens its sheet, several open the calendar. `named`: a list of several classes.
export default function ForgottenRow({ section, named, skip }) {
  const { t } = useTranslation();
  const days = (section.missed ?? []).filter((d) => d !== skip);
  if (!days.length) return null;
  const dates = days.map((d) => dayjs(d).format('ddd D MMM')).join(', ');
  const title = t('attendance.missedDays', { count: days.length });
  return (
    <Row
      wait
      icon={named ? undefined : 'date'}
      to={`/attendance/${section.id}?${days.length === 1 ? `date=${days[0]}` : 'pick=1'}`}
      title={named ? section.name : title}
      detail={[dates, named && section.teacherName].filter(Boolean).join(', ')}
    />
  );
}
