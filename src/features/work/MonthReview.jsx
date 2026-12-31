import dayjs from 'dayjs';
import { Box, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Section } from '../../shared/components/pieces';
import { topicsDone } from './figures';
import Judge from './Judge';
import { POINTS } from './points';
import { Stars } from './Stars';

const EMPTY = { rating: null, remark: null };

// What the school thinks of a teacher's month: stars and a remark for each point, their average, and a remark for the whole.
export default function MonthReview({ userId, data }) {
  const { t } = useTranslation();
  const { month, reviews } = data;
  const review = reviews[0] ?? { ...EMPTY, points: {} };
  const path = `/teacher-work/${userId}/months/${month}`;
  const rated = POINTS.filter((key) => review.points[key]?.rating).length;
  return (
    <Section title={t('work.monthReview', { month: dayjs(`${month}-01`).format('MMMM') })} note={t('work.hidden')}>
      <Box
        sx={{ maxWidth: 820, bgcolor: 'background.paper', borderRadius: '24px', px: { xs: 2, sm: 2.5 }, '& > * + *': { borderTop: 1, borderColor: 'divider' } }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, py: 2 }}>
          <Typography sx={{ fontWeight: 600 }}>{t('work.pointsRated', { done: rated, total: POINTS.length })}</Typography>
          {review.rating && (
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1, fontWeight: 700, fontSize: '1.2rem' }}>
              <Stars value={review.rating} size={24} /> {review.rating}
            </Stack>
          )}
        </Stack>
        {POINTS.map((key) => (
          <Judge
            key={key}
            path={path}
            body={(said) => ({ points: { [key]: said } })}
            value={review.points[key] ?? EMPTY}
            title={t(`work.points.${key}`)}
            label={t(`work.points.${key}`)}
            hint={key === 'syllabus' && data.totals.planned ? `${t('work.topicsDone')}: ${topicsDone(t, data.totals)}` : undefined}
          />
        ))}
        <Judge
          path={path}
          body={({ remark }) => ({ remark })}
          value={{ rating: null, remark: review.remark }}
          title={t('work.monthRemark')}
          label={t('work.monthRemark')}
          stars={false}
        />
      </Box>
    </Section>
  );
}
