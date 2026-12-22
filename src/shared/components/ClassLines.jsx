import { Box, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { SIGNAL } from '../utils/statusColours';
import { Row, Rows, SignalBar } from './register';

// Today's attendance, one line per class: the classes that are still missing come first, each with the teacher to ask;
// then every other class with its traffic light. On a day off nothing is missing.
export default function ClassLines({ sections, dayOff }) {
  const { t } = useTranslation();
  const waiting = sections.filter((s) => !s.submittedAt);
  const done = sections.filter((s) => s.submittedAt);
  const missing = (s) => (s.teacherName ? t('attendance.notTakenBy', { name: s.teacherName }) : t('today.attendanceNotTaken'));
  return (
    <>
      <Rows sx={{ '& .line': { minHeight: 48 }, '& .line .main': { flex: '0 0 28%' }, '& .light': { flex: 1 }, '& .line .end': { minWidth: 58 } }}>
        {waiting.map((s) => (
          <Row key={s.id} to={`/attendance/${s.id}`} wait={!dayOff} title={s.name} detail={dayOff ? undefined : missing(s)} />
        ))}
        {done.map((s) => {
          const [present, absent, leave] = [s.present || 0, s.absent || 0, s.leave || 0];
          return (
            <Row
              key={s.id}
              className="line"
              to={`/attendance/${s.id}`}
              title={s.name}
              aria-label={`${s.name}: ${t('attendance.savedSummary', { present, absent })}`}
            >
              <span className="light">
                <SignalBar present={present} leave={leave} absent={absent} />
              </span>
              <span className="end">{t('common.of', { done: present, total: present + absent + leave })}</span>
            </Row>
          );
        })}
      </Rows>
      {done.length > 0 && <SignalLegend />}
    </>
  );
}

// What the three colours say.
export function SignalLegend() {
  const { t } = useTranslation();
  return (
    <Stack direction="row" sx={{ columnGap: 2, flexWrap: 'wrap', mt: 1, color: 'text.secondary', fontSize: '0.92rem' }}>
      {['P', 'L', 'A'].map((k) => (
        <Box key={k} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
          <Box aria-hidden component="i" sx={{ width: 14, height: 10, borderRadius: '2px', bgcolor: SIGNAL[k] }} />
          {t(`attendance.status.${k}`)}
        </Box>
      ))}
    </Stack>
  );
}
