import { useRef, useState } from 'react';
import dayjs from 'dayjs';
import { flushSync } from 'react-dom';
import { Box, Button, FormControlLabel, Stack, Switch } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { api } from '../../api/client';
import Segments from '../../shared/components/Segments';
import { Fact, Facts, Section } from '../../shared/components/pieces';
import { EmptyState, Query, useTitle } from '../../shared/components/ui';
import { useAction } from '../../shared/hooks/useNotify';
import { I } from '../../theme/icons';
import RegisterFilter from '../attendance/RegisterFilter';
import { timeText } from '../attendance/registerTime';
import { figuresOf } from './figures';
import Judge from './Judge';
import ReportPaper from './ReportPaper';
import { Stars } from './Stars';
import useTime from './useTime';
import WorkCard from './WorkCard';

const SHOW = { all: () => true, open: (w) => !w.reviewedAt && !w.withdrawn, bare: (w) => !w.photos.length };

// Waits until the photos of the printed pages are there, so that none is empty in the PDF. One that cannot be loaded does not hold it up.
const loaded = (box, onStep) => {
  const all = [...box.querySelectorAll('img')];
  let done = 0;
  const step = () => onStep((done += 1), all.length);
  return Promise.all(
    all.map((img) =>
      (img.complete ? Promise.resolve() : new Promise((ok) => ['load', 'error'].forEach((e) => img.addEventListener(e, ok, { once: true })))).then(step),
    ),
  );
};

// Everything one teacher did in some time, with what the school thinks of it: to read, to judge, to print (or save as PDF) and as Excel.
export default function TeacherReport({ userId }) {
  const { t } = useTranslation();
  const run = useAction();
  const { time, year, set } = useTime();
  const [show, setShow] = useState('all');
  const [judged, setJudged] = useState(true); // the ratings are printed too
  const [printed, setPrinted] = useState(null); // the time whose large photos are loaded: only when it is printed
  const [step, setStep] = useState(null);
  const paper = useRef(null);
  const q = useGet(time.ask && `/teacher-work/${userId}`, time.ask ?? undefined);
  const data = q.data?.data;
  const key = data && `${data.from}${data.to}`;
  // Also the name of the PDF.
  useTitle(data ? `${data.teacher.name}, ${timeText(data)}` : t('nav.teacherWork'));
  const print = async () => {
    flushSync(() => {
      setPrinted(key);
      setStep('');
    });
    await loaded(paper.current, (done, total) => setStep(t('work.loadingPhotos', { done, total })));
    flushSync(() => setStep(null));
    window.print();
  };
  return (
    <>
      <Box className="no-print">
        <Stack
          direction="row"
          sx={{
            gap: 1,
            flexWrap: 'wrap',
            alignItems: 'center',
            mb: 1.5,
            '& > .MuiButton-root': { flex: { xs: '1 1 0', sm: '0 0 auto' }, px: { xs: 1, sm: 2.5 }, fontSize: { xs: 'min(0.95rem, 3.9vw)', sm: '1rem' } },
          }}
        >
          <Button variant="contained" startIcon={<I.print />} disabled={!data || step !== null} onClick={print}>
            {step || t('common.print')}
          </Button>
          <Button
            variant="tonal"
            startIcon={<I.download />}
            disabled={!data}
            onClick={() => run(() => api.download(`/teacher-work/${userId}`, { ...time.ask, format: 'xlsx' }, 'work.xlsx'))}
          >
            {t('common.downloadExcel')}
          </Button>
          <FormControlLabel
            sx={{ mx: 1, gap: 1 }}
            control={<Switch checked={judged} onChange={(e) => setJudged(e.target.checked)} />}
            label={t('work.printRatings')}
          />
        </Stack>
        <RegisterFilter time={time} year={year} classes={false} set={set} />
      </Box>
      {time.ask && (
        <Query q={q}>
          {({ data: x }) => {
            const works = x.works.filter(SHOW[show]);
            const counts = Object.fromEntries(Object.entries(SHOW).map(([k, f]) => [k, x.works.filter(f).length]));
            return (
              <>
                <Stack className="no-print" sx={{ gap: 3 }}>
                  <Facts>
                    {figuresOf(t, x).map(([name, value]) => (
                      <Fact key={name} label={name}>
                        {String(value)}
                      </Fact>
                    ))}
                    <Fact label={t('work.rating')}>{x.totals.rating ? <Stars value={x.totals.rating} size={20} /> : t('work.notRated')}</Fact>
                  </Facts>
                  {x.month && (
                    <Section title={t('work.monthRemark', { month: dayjs(`${x.month}-01`).format('MMMM') })} note={t('work.hidden')}>
                      <Box sx={{ maxWidth: 820 }}>
                        <Judge
                          key={x.month}
                          path={`/teacher-work/${userId}/months/${x.month}`}
                          value={x.reviews[0] ?? { rating: null, remark: null }}
                          label={dayjs(`${x.month}-01`).format('MMMM YYYY')}
                        />
                      </Box>
                    </Section>
                  )}
                  <Section title={t('work.activitiesTitle')} note={x.month ? undefined : t('work.hidden')}>
                    {x.works.length > 0 && (
                      <Segments
                        kind="choice"
                        aria-label={t('work.activitiesTitle')}
                        value={show}
                        onChange={setShow}
                        items={Object.keys(SHOW).map((value) => ({ value, label: `${t(`work.show.${value}`)} (${counts[value]})` }))}
                        sx={{ my: 1.5 }}
                      />
                    )}
                    {works.length ? (
                      <Stack sx={{ gap: 1.5, maxWidth: 820 }}>
                        {works.map((w) => (
                          <WorkCard key={w.id} work={w}>
                            <Judge path={`/teacher-work/works/${w.id}`} value={w} label={w.content} />
                          </WorkCard>
                        ))}
                      </Stack>
                    ) : (
                      <EmptyState icon={x.works.length ? 'done' : 'syllabus'} title={t(x.works.length ? 'work.nothingHere' : 'work.none')} />
                    )}
                  </Section>
                </Stack>
                <div ref={paper}>
                  <ReportPaper data={x} judged={judged} large={printed === key} />
                </div>
              </>
            );
          }}
        </Query>
      )}
    </>
  );
}
