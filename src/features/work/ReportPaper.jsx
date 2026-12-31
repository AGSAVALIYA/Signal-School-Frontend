import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { styled } from '@mui/material/styles';
import { useAuth } from '../../app/AuthContext';
import { ParentLogo, SchoolLogo } from '../../shared/components/Logo';
import { fmtDate, todayISO } from '../../shared/utils/format';
import { roleName } from '../../shared/utils/permissions';
import { timeText } from '../attendance/registerTime';
import { figuresOf } from './figures';
import { pointName, pointsFor } from './points';
import { Stars } from './Stars';

const INK = '#1b1f27';
const LINE = '#cfd6e4';
// The colours are fixed, as it is printed the same in every look of the app. Sizes in mm and pt: this is only ever paper.
const Paper = styled('article')(({ theme: th }) => ({
  color: INK,
  fontSize: '9.5pt',
  lineHeight: 1.4,
  paddingRight: '0.5mm', // the line on the right is on the page
  printColorAdjust: 'exact',
  WebkitPrintColorAdjust: 'exact',
  '& p, & h1, & h2, & h3, & dl, & dd, & dt': { margin: 0 },
  '& .top': { display: 'flex', alignItems: 'center', gap: '5mm', paddingBottom: '3.5mm', borderBottom: `0.7mm solid ${th.md.primary}` },
  '& .top div': { flex: 1 },
  '& .top b': { display: 'block', fontSize: '14pt', lineHeight: 1.2 },
  '& .top img': { height: '17mm', maxWidth: '30mm', objectFit: 'contain' },
  '& h1': { fontSize: '19pt', lineHeight: 1.15, marginTop: '6mm' },
  '& .who': { fontSize: '10.5pt', color: '#4a5263', marginTop: '1mm' },
  '& .time': { fontSize: '12pt', fontWeight: 700, color: th.md.primary, marginTop: '1.5mm' },
  '& dl': { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '2mm', margin: '5mm 0' },
  '& dl > div': { border: `0.25mm solid ${LINE}`, borderRadius: '2.5mm', padding: '2mm 2.5mm' },
  '& dt': { fontSize: '7.8pt', color: '#4a5263', lineHeight: 1.25 },
  '& dd': { fontSize: '12.5pt', fontWeight: 700, lineHeight: 1.3 },
  '& h2': { fontSize: '13pt', margin: '6mm 0 2.5mm', breakAfter: 'avoid' },
  '& .judged': {
    display: 'flex',
    gap: '3mm',
    alignItems: 'flex-start',
    marginTop: '2mm',
    padding: '2mm 2.5mm',
    borderRadius: '2mm',
    backgroundColor: '#fdf3e1',
    breakInside: 'avoid',
  },
  '& .judged p': { whiteSpace: 'pre-line', flex: 1 },
  '& table': { width: '100%', borderCollapse: 'collapse', breakInside: 'avoid' },
  '& th, & td': { border: `0.25mm solid ${LINE}`, padding: '1.4mm 2.5mm', textAlign: 'left', verticalAlign: 'top', whiteSpace: 'pre-line' },
  '& th': { fontWeight: 600, width: '62mm' },
  '& td:nth-of-type(1)': { width: '31mm', whiteSpace: 'nowrap' },
  '& td:nth-of-type(2)': { overflowWrap: 'anywhere' },
  '& tfoot th, & tfoot td': { fontWeight: 700, backgroundColor: '#fdf3e1' },
  '& .work': { display: 'flex', gap: '4mm', padding: '3.5mm 0', borderTop: `0.25mm solid ${LINE}`, breakInside: 'avoid' },
  '& .date': { width: '17mm', flexShrink: 0, textAlign: 'center', color: '#4a5263', fontSize: '8.5pt', lineHeight: 1.25 },
  '& .date b': { display: 'block', fontSize: '17pt', lineHeight: 1.1, color: th.md.primary },
  '& .what': { flex: 1, minWidth: 0 },
  '& h3': { fontSize: '11.5pt', lineHeight: 1.3, overflowWrap: 'anywhere' },
  '& .for': { color: '#4a5263' },
  '& .note': { marginTop: '1mm', whiteSpace: 'pre-line', overflowWrap: 'anywhere' },
  '& .bare': { marginTop: '1mm', fontWeight: 700, color: '#9a3412' },
  // Whole photos, never cut: the fewer there are, the larger.
  '& .photos': { display: 'flex', gap: '2mm', marginTop: '2mm' },
  '& .photos img': {
    maxWidth: 'calc((100% - (var(--n) - 1) * 2mm) / var(--n))',
    height: 'var(--high)',
    objectFit: 'contain',
    objectPosition: '0 0',
    borderRadius: '1.5mm',
  },
  '& .sign': { display: 'flex', justifyContent: 'space-between', gap: '20mm', marginTop: '18mm', breakInside: 'avoid' },
  '& .sign span': { flex: 1, borderTop: `0.25mm solid ${INK}`, paddingTop: '1.5mm', textAlign: 'center' },
  '& .made': { marginTop: '6mm', fontSize: '7.5pt', color: '#4a5263' },
}));
const HIGH = { 1: '52mm', 2: '42mm', 3: '39mm' };

const Judged = ({ rating, remark }) => (
  <div className="judged">
    {rating && <Stars value={rating} size={14} />}
    <p>{remark}</p>
  </div>
);

// The report of a teacher on A4: who, the numbers, and every activity with its photos. `judged`: with the ratings and remarks. `large`: with the
// large photos; before that the small ones stand in, as nobody sees this on the screen.
export default function ReportPaper({ data, judged, large }) {
  const { t } = useTranslation();
  const { school } = useAuth();
  const { teacher, totals, reviews } = data;
  // For a month always, also to fill in by hand.
  const months = !judged ? [] : data.month && !reviews.length ? [{ month: data.month, rating: null, remark: null, points: {} }] : reviews;
  const classes = teacher.assignments.map((a) => (a.role === 'class_teacher' ? `${a.class} (${t('classes.classTeacher')})` : `${a.subject}, ${a.class}`));
  const works = data.works.filter((w) => !w.withdrawn);
  return (
    <Paper className="print-only print-portrait">
      <div className="top">
        <SchoolLogo src={school?.logoUrl} />
        <div>
          <b>{school?.name}</b>
          {school?.address}
        </div>
        <ParentLogo />
      </div>
      <h1>{teacher.name}</h1>
      <p className="who">{[roleName(t, teacher), ...classes].join('  |  ')}</p>
      <p className="time">
        {t('work.reportTitle')}, {timeText(data)}
      </p>
      <dl>
        {figuresOf(t, data).map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        {judged && totals.rating && (
          <div>
            <dt>{t('work.rating')}</dt>
            <dd>
              <Stars value={totals.rating} size={15} /> {totals.rating}
            </dd>
          </div>
        )}
      </dl>
      {months.map((r) => (
        <section key={r.month}>
          <h2>{t('work.monthReview', { month: dayjs(`${r.month}-01`).format('MMMM YYYY') })}</h2>
          <table>
            <tbody>
              {pointsFor(data.points, r).map(({ key, name }) => (
                <tr key={key}>
                  <th scope="row">{pointName(t, { key, name })}</th>
                  <td>
                    <Stars value={r.points[key]?.rating} size={16} blank />
                  </td>
                  <td>{r.points[key]?.remark}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{t('work.wholeMonth')}</th>
                <td>
                  <Stars value={r.rating} size={16} blank /> {r.rating}
                </td>
                <td>{r.remark}</td>
              </tr>
            </tfoot>
          </table>
        </section>
      ))}
      <h2>{t('work.activitiesTitle')}</h2>
      {!works.length && <p>{t('work.none')}</p>}
      {works.map((w) => (
        <section key={w.id} className="work">
          <div className="date">
            <b>{dayjs(w.taughtOn).format('D')}</b>
            {dayjs(w.taughtOn).format('MMM YYYY')}
            <br />
            {dayjs(w.taughtOn).format('dddd')}
          </div>
          <div className="what">
            <h3>{w.content}</h3>
            <p className="for">{[w.subjectName, ...w.classNames].join(', ')}</p>
            {w.note && <p className="note">{w.note}</p>}
            {w.photos.length ? (
              <div className="photos" style={{ '--n': w.photos.length, '--high': HIGH[w.photos.length] ?? HIGH[3] }}>
                {w.photos.map((p) => (
                  <img key={p.id} src={large ? p.url : p.thumbUrl} alt="" />
                ))}
              </div>
            ) : (
              <p className="bare">{t('work.noPhoto')}</p>
            )}
            {judged && (w.rating || w.remark) && <Judged rating={w.rating} remark={w.remark} />}
          </div>
        </section>
      ))}
      <div className="sign">
        <span>{t('syllabus.teacher')}</span>
        <span>{t('staff.roles.admin')}</span>
      </div>
      <p className="made">{t('work.printedOn', { date: fmtDate(todayISO()) })}</p>
    </Paper>
  );
}
