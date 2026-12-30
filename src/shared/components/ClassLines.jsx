import { Box, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { SIGNAL } from '../utils/statusColours';
import { isTaken, isWaiting } from '../../features/attendance/schoolDay';
import useDesktop from '../hooks/useDesktop';
import DataTable from './DataTable';
import { Row, Rows, SignalBar } from './pieces';

// Today's attendance, one line per class: the classes that are still missing come first, each with the teacher to ask;
// then every other class with its traffic light. On a day off nothing is missing. On a computer the same is a table.
export default function ClassLines({ sections, dayOff }) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const waiting = sections.filter(isWaiting);
  const done = sections.filter(isTaken);
  const empty = sections.filter((s) => !isWaiting(s) && !isTaken(s));
  const missing = (s) => (s.teacherName ? t('attendance.notTakenBy', { name: s.teacherName }) : t('today.attendanceNotTaken'));
  if (desktop) return <ClassTable rows={[...waiting, ...done, ...empty]} dayOff={dayOff} />;
  return (
    <>
      <Rows sx={{ '& .line': { minHeight: 52 }, '& .line .main': { flex: '0 0 28%' }, '& .light': { flex: 1 }, '& .line .end': { minWidth: 58 } }}>
        {waiting.map((s) => (
          <Row key={s.id} to={`/attendance/${s.id}`} wait={!dayOff} title={s.name} detail={dayOff ? undefined : missing(s)} />
        ))}
        {done.map((s) => {
          const [present, absent, leave] = [s.present || 0, s.absent || 0, s.leave || 0];
          return (
            <Row key={s.id} className="line" to={`/attendance/${s.id}`} title={s.name}>
              <span className="light">
                <SignalBar present={present} leave={leave} absent={absent} />
              </span>
              <span className="end">{t('common.of', { done: present, total: present + absent + leave })}</span>
            </Row>
          );
        })}
        {empty.map((s) => (
          <Row key={s.id} to={`/attendance/${s.id}`} title={s.name} detail={t('attendance.noStudents')} />
        ))}
      </Rows>
      {done.length > 0 && <SignalLegend />}
    </>
  );
}

const LINE = { display: 'grid', gridTemplateColumns: 'minmax(40px, 1fr) auto', alignItems: 'center', gap: 1.5 };
function ClassTable({ rows, dayOff }) {
  const { t } = useTranslation();
  const number = (key, field) => ({
    key,
    title: t(`attendance.status.${key}`),
    num: true,
    short: true,
    cell: (s) => (isTaken(s) ? s[field] || 0 : ''),
  });
  return (
    <DataTable
      label={t('attendance.byClass')}
      rows={rows}
      to={(s) => `/attendance/${s.id}`}
      columns={[
        { key: 'name', title: t('students.fields.class'), short: true, cell: (s) => s.name },
        {
          key: 'P',
          title: t('attendance.status.P'),
          cell: (s) => {
            if (!isWaiting(s) && !isTaken(s)) return <span className="quiet">{t('attendance.noStudents')}</span>;
            if (isWaiting(s))
              return (
                !dayOff && (
                  <Box component="span" sx={{ display: 'grid', justifyItems: 'start', gap: 0.25, py: 0.25 }}>
                    <span className="tag">{t('today.notYet')}</span>
                    {s.teacherName}
                  </Box>
                )
              );
            const [present, absent, leave] = [s.present || 0, s.absent || 0, s.leave || 0];
            return (
              <Box component="span" sx={LINE}>
                <SignalBar present={present} leave={leave} absent={absent} />
                <b>{t('common.of', { done: present, total: present + absent + leave })}</b>
              </Box>
            );
          },
        },
        number('L', 'leave'),
        number('A', 'absent'),
      ]}
    />
  );
}

// What the three colours say.
export function SignalLegend() {
  const { t } = useTranslation();
  return (
    <Stack direction="row" sx={{ columnGap: 2, flexWrap: 'wrap', mt: 1, color: 'text.secondary', fontSize: '0.92rem' }}>
      {['P', 'L', 'A'].map((k) => (
        <Box key={k} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
          <Box aria-hidden component="i" sx={{ width: 16, height: 10, borderRadius: '5px', bgcolor: SIGNAL[k] }} />
          {t(`attendance.status.${k}`)}
        </Box>
      ))}
    </Stack>
  );
}
