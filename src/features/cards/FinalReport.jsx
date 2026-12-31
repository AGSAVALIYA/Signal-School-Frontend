import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { ParentLogo, SchoolLogo } from '../../shared/components/Logo';
import { todayISO } from '../../shared/utils/format';
import { ResultTable } from '../marks/ReportCard';
import { FINAL_WORDS as W, CARE, FORMS, GRADES, GRADE_NAMES, HOME, MONTH_NAMES, TERMS, TERM_NAMES, TITLES, WHO, noteOf } from './forms';
import { commentsOf, summaryOf } from './final';
import { MONTHS, coverOf, deva, monthRows } from './paper';

const LINE = '#cfd6e4';
// Fixed colours, as it is printed the same in every look of the app: the green and the orange of the school's card. On a phone tables that are too
// wide scroll; on paper everything is smaller and the lines of the card stand in two columns.
const Paper = styled('article')({
  '--gap': '22px',
  backgroundColor: '#fff',
  color: '#1b1f27',
  borderRadius: 24,
  padding: 'clamp(16px, 4vw, 32px)',
  fontSize: '1rem',
  lineHeight: 1.45,
  printColorAdjust: 'exact',
  WebkitPrintColorAdjust: 'exact',
  '& h2, & h3, & h4, & p, & dl, & dd, & dt': { margin: 0 },
  '& .top': { display: 'flex', alignItems: 'center', gap: 16, paddingBottom: 14, borderBottom: '3px solid #4bb591' },
  '& .top > div': { flex: 1, minWidth: 0, textAlign: 'center' },
  '& .top b': { display: 'block', fontSize: '1.25em', lineHeight: 1.25 },
  '& .top img': { height: 58, maxWidth: 90, objectFit: 'contain' },
  '& h2': { fontSize: '1.45em', lineHeight: 1.25, color: '#c81e1e' },
  '& h3': { fontSize: '1.12em', lineHeight: 1.3, margin: 'var(--gap) 0 8px', color: '#0f6b4c', breakAfter: 'avoid' },
  '& .who': { display: 'flex', gap: 18, marginTop: 18, alignItems: 'flex-start' },
  '& .who img': { width: 96, height: 112, objectFit: 'cover', borderRadius: 10, flexShrink: 0 },
  '& .who dl': { flex: 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))', gap: '8px 18px' },
  '& dt': { fontSize: '0.85em', color: '#4a5263' },
  '& dd': { fontWeight: 700, overflowWrap: 'anywhere' },
  '& .name': { gridColumn: '1 / -1', fontSize: '1.2em' },
  '& .scroll': { overflowX: 'auto' },
  '& table': { width: '100%', borderCollapse: 'collapse', breakInside: 'avoid' },
  '& th, & td': { border: `1px solid ${LINE}`, padding: '6px 8px', textAlign: 'center', verticalAlign: 'middle' },
  '& thead th': { backgroundColor: '#0f6b4c', color: '#fff', fontWeight: 600 },
  '& tbody th': { textAlign: 'left', fontWeight: 600 },
  '& .sum > *': { backgroundColor: '#e3f4ec', fontWeight: 700 },
  '& .year': { backgroundColor: '#fdf3e1', fontWeight: 700 },
  '& .left': { textAlign: 'left', overflowWrap: 'anywhere' },
  '& .hint': { marginTop: 8, fontSize: '0.88em', color: '#4a5263' },
  '& .pair': { display: 'grid', gap: '0 24px', gridTemplateColumns: 'minmax(0, 1fr)', '@media (min-width: 900px)': { gridTemplateColumns: '1fr 1fr' } },
  // As long as there are comments: it may go on on the next page, but never inside a row.
  '& .words': { breakInside: 'auto', '& tr': { breakInside: 'avoid' }, '& th:first-of-type': { width: '42%' } },
  '& .words td': { textAlign: 'left', overflowWrap: 'anywhere' },
  '& .words .term': { textAlign: 'center', width: '1%', whiteSpace: 'nowrap' },
  '& .lines': { columnGap: 28, '@media (min-width: 900px)': { columnCount: 2 } },
  '& .lines section': { breakInside: 'avoid', paddingBottom: 14 },
  '& .lines h4': { fontSize: '1em', color: '#c81e1e', lineHeight: 1.25 },
  '& .line': {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) repeat(4, 1.9em)',
    alignItems: 'center',
    borderBottom: `1px solid ${LINE}`,
    padding: '4px 0',
    '& > b': { textAlign: 'center' },
    '& > .notes': { gridColumn: '1 / -1', fontSize: '0.88em', color: '#1a2b6d', overflowWrap: 'anywhere' },
  },
  '& .head': {
    alignItems: 'end',
    borderBottomWidth: 2,
    '& > span': { fontSize: '0.72em', color: '#4a5263', fontWeight: 600, textAlign: 'center', whiteSpace: 'nowrap' },
  },
  // The table of the marks is that of the other report card.
  '& .marks': {
    '& th, & td': { font: 'inherit', color: 'inherit' },
    '& thead th': { color: '#fff', fontWeight: 600 },
    '& tbody td:first-of-type': { textAlign: 'left', fontWeight: 600 },
  },
  '& .sign': { display: 'flex', justifyContent: 'space-between', gap: 24, marginTop: 64, breakInside: 'avoid' },
  '& .sign span': { flex: 1, borderTop: '1px solid currentColor', paddingTop: 6, textAlign: 'center', fontSize: '0.9em' },
  '& .short': { display: 'none' },
  '@media screen and (max-width: 600px)': {
    '& .short': { display: 'inline' },
    '& .long': { display: 'none' },
    '& .who dl': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
    '& .terms': { '& th, & td': { padding: '6px 5px' } },
  },
  '@media print': {
    '--gap': '3.5mm',
    padding: 0,
    borderRadius: 0,
    fontSize: '8.8pt',
    lineHeight: 1.32,
    '& .top': { paddingBottom: '2.5mm' },
    '& .top img': { height: '15mm', maxWidth: '26mm' },
    '& .who': { marginTop: '3mm' },
    '& .who img': { width: '22mm', height: '26mm' },
    '& .who dl': { gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5mm 4mm' },
    '& h3': { marginBottom: '1.5mm' },
    '& th, & td, & .marks th, & .marks td': { padding: '0.65mm 1.5mm' },
    '& .pair': { gridTemplateColumns: '1fr 1fr', gap: '0 6mm' },
    '& .scroll': { overflow: 'visible' },
    '& .lines': { columnCount: 2, columnGap: '7mm' },
    '& .lines section': { paddingBottom: '2.5mm' },
    '& .line': { padding: '0.6mm 0' },
    '& .sign': { marginTop: '14mm' },
  },
});

const Letter = ({ of }) => (of ? <b>{GRADES[of]}</b> : '–');
// Short on a phone, where four full names are too wide.
const Both = ({ long, short }) => (
  <>
    <span className="long">{long}</span>
    <span className="short">{short}</span>
  </>
);
const Terms = () =>
  TERM_NAMES.map((name, i) => (
    <th key={name}>
      <Both long={name} short={W.short[i]} />
    </th>
  ));
// A grade that is given twice a year, with the words beside it.
const Twice = ({ answers, title, names, what }) =>
  names.some((_, i) => [1, 2].some((half) => answers[`${what}.${i + 1}.${half}`] || answers[noteOf(`${what}.${i + 1}.${half}`)])) && (
    <div>
      <h3>{title}</h3>
      <table>
        <thead>
          <tr>
            <th aria-hidden="true" />
            <th>{TERM_NAMES[1]}</th>
            <th>{TERM_NAMES[3]}</th>
          </tr>
        </thead>
        <tbody>
          {names.map((name, i) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {[1, 2].map((half) => {
                const place = `${what}.${i + 1}.${half}`;
                return (
                  <td key={half}>
                    <Letter of={answers[place]} /> {answers[noteOf(place)]}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

// The whole year of a child on one report: what all terms of the school's card say, attendance, weight and height, marks and remarks.
// `data`: what GET /report-cards/:id says with the term YEAR. In Marathi like the card, whatever language the app has.
export default function FinalReport({ data }) {
  const { t } = useTranslation();
  const form = FORMS[data.form];
  const { answers: a, months, student } = data;
  const cover = coverOf({ student, section: data.section, year: data.year, today: todayISO() });
  const { sections, whole, counts } = summaryOf(form, a);
  const sum = (what) => {
    const days = Object.values(months).map((x) => x[what]);
    return days.some((n) => n !== undefined) ? deva(days.reduce((x, n) => x + (n ?? 0), 0)) : '';
  };
  const [present, absent] = [sum('present'), sum('absent')];
  const { attendance } = data;
  const rows = monthRows(months);
  const traits = form.nature?.map((name, n) => [name, TERMS.map((term) => a[`nature.${n + 1}.${term}`])]).filter(([, ticks]) => ticks.some(Boolean)) ?? [];
  const meetings = [1, 2, 3].filter((n) => a[`meet.${n}.topic`] || a[`meet.${n}.who`]);
  const comments = commentsOf(form, a);
  return (
    <Paper className="print-portrait print-page" lang="mr" aria-label={t('cards.finalOf', { name: student.name })}>
      <div className="top">
        <SchoolLogo src={data.school.logoUrl} />
        <div>
          <b>{data.school.name}</b>
          <h2>
            {W.title}, {cover.year}
          </h2>
        </div>
        <ParentLogo />
      </div>
      <div className="who">
        {data.photoUrl && <img src={data.photoUrl} alt="" />}
        <dl>
          {[
            [W.name, cover.name, 'name'],
            [W.class, cover.class],
            [W.roll, data.rollNumber && deva(data.rollNumber)],
            [W.register, student.grNumber],
            [W.born, cover.born],
            [W.guardian, student.guardianName],
            [W.attendance, attendance.total ? `${deva(attendance.present)} / ${deva(attendance.total)} (${deva(attendance.percent)}%)` : null],
          ].map(
            ([name, value, className]) =>
              value && (
                <div key={name} className={className}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ),
          )}
        </dl>
      </div>

      {comments.length > 0 && (
        <>
          <h3>{W.comments}</h3>
          <table className="words">
            <thead>
              <tr>
                <th>{W.about}</th>
                <th>{W.term}</th>
                <th>{W.comment}</th>
              </tr>
            </thead>
            <tbody>
              {comments.map(({ place, about, term, text }) => (
                <tr key={place}>
                  <th scope="row">{about}</th>
                  <td className="term">{term}</td>
                  <td>{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h3>{W.progress}</h3>
      <div className="scroll" role="region" aria-label={W.progress} tabIndex={0}>
        <table className="terms">
          <thead>
            <tr>
              <th>{W.section}</th>
              <Terms />
              <th>
                <Both long={W.year} short={W.yearShort} />
              </th>
            </tr>
          </thead>
          <tbody>
            {sections.map((s) => (
              <tr key={s.letter}>
                <th scope="row">
                  {s.letter}. {s.title}
                </th>
                {s.terms.map((grade, i) => (
                  <td key={TERM_NAMES[i]}>
                    <Letter of={grade} />
                  </td>
                ))}
                <td className="year">
                  <Letter of={s.year} />
                </td>
              </tr>
            ))}
            <tr className="sum">
              <th scope="row">{W.whole}</th>
              {[...whole.terms, whole.year].map((grade, i) => (
                <td key={TERM_NAMES[i] ?? 'year'}>
                  <Letter of={grade} />
                </td>
              ))}
            </tr>
            {counts.map(({ grade, terms }) => (
              <tr key={grade}>
                <th scope="row">
                  {GRADES[grade]} – {GRADE_NAMES[grade]} ({W.lines})
                </th>
                {terms.map((n, i) => (
                  <td key={TERM_NAMES[i]}>{deva(n)}</td>
                ))}
                <td className="year">{deva(terms.reduce((x, n) => x + n, 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">{W.averages}</p>

      {rows.flat().some(Boolean) && (
        <>
          <h3>{W.months}</h3>
          <div className="scroll" role="region" aria-label={W.months} tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>{W.month}</th>
                  {MONTHS.map((month) => (
                    <th key={month}>{MONTH_NAMES[month]}</th>
                  ))}
                  <th>{W.total}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, r) => (
                  <tr key={W.monthRows[r]}>
                    <th scope="row">{W.monthRows[r]}</th>
                    {row.map((text, i) => (
                      <td key={MONTHS[i]}>{text}</td>
                    ))}
                    <td className="year">{[present, absent][r]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {data.terms?.length > 0 && (
        <>
          <h3>{W.marks}</h3>
          <div className="marks">
            <ResultTable data={data} />
          </div>
        </>
      )}

      {traits.length > 0 && (
        <>
          <h3>{TITLES.nature}</h3>
          <table>
            <thead>
              <tr>
                <th>{W.trait}</th>
                <Terms />
              </tr>
            </thead>
            <tbody>
              {traits.map(([name, ticks]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {ticks.map((on, i) => (
                    <td key={TERM_NAMES[i]}>{on && '✓'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      <div className="pair">
        <Twice answers={a} title={TITLES.care} names={CARE} what="care" />
        <Twice answers={a} title={TITLES.home} names={HOME} what="home" />
      </div>
      {meetings.length > 0 && (
        <>
          <h3>{TITLES.meet}</h3>
          <table>
            <thead>
              <tr>
                <th>{TITLES.topic}</th>
                <th>{TITLES.who}</th>
              </tr>
            </thead>
            <tbody>
              {meetings.map((n) => (
                <tr key={n}>
                  <td className="left">{a[`meet.${n}.topic`]}</td>
                  <td>{WHO[a[`meet.${n}.who`]]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      <div className="sign">
        {W.signs.map((who) => (
          <span key={who}>{who}</span>
        ))}
      </div>

      <h3>{W.details}</h3>
      <div className="lines">
        {form.sections.map(([letter, title, lines], s) => (
          <section key={letter}>
            <div className="line head">
              <h4>
                {letter}. {title}
              </h4>
              {W.short.map((name) => (
                <span key={name} aria-hidden="true">
                  {name}
                </span>
              ))}
            </div>
            {lines.map((text, n) => {
              const id = `${s + 1}.${n + 1}`;
              const notes = TERMS.filter((term) => a[noteOf(`${id}.${term}`)]);
              return (
                <div key={id} className="line">
                  <span>{text}</span>
                  {TERMS.map((term) => (
                    <b key={term}>{GRADES[a[`${id}.${term}`]] ?? '–'}</b>
                  ))}
                  {notes.length > 0 && (
                    <span className="notes">{notes.map((term) => `${TERM_NAMES[term - 1]}: ${a[noteOf(`${id}.${term}`)]}`).join('; ')}</span>
                  )}
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </Paper>
  );
}
