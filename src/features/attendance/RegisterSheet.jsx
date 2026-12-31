import { memo, useMemo } from 'react';
import { styled, useTheme } from '@mui/material/styles';
import { Link } from 'react-router';
import { TableBox } from '../../shared/components/pieces';
import { useAuth } from '../../app/AuthContext';
import { paperRows } from './registerCounts';

// The table of a register or of results, on the screen and on paper. The colours are the same on both; how large everything is on paper
// stands in styles.css (`.paper`), with the numbers worked out here, so that a class of 40 fits on one page.
const Table = styled('table')(({ theme: th }) => {
  const { palette: p, table } = th;
  return {
    fontVariantNumeric: 'tabular-nums',
    '& [data-status=A], & [data-low]': { color: p.error.main, fontWeight: 700 },
    '@media screen': {
      width: '100%',
      borderCollapse: 'separate',
      borderSpacing: 0,
      lineHeight: 1.25,
      '& .paper-head': { display: 'none' },
      '& th, & td': { padding: '5px 3px', height: 38, boxSizing: 'border-box', textAlign: 'center', borderBottom: table.line, borderInlineEnd: table.line },
      '& tr > :last-child': { borderInlineEnd: 0 },
      '& tbody tr:last-child > *': { borderBottom: 0 },
      '& thead th': table.head,
      '& thead small': { display: 'block', fontSize: '0.74rem', fontWeight: 500 },
      '& tbody th': { fontWeight: 400 },
      // All days of a month and the totals beside the menu of a small computer.
      '& .day': { minWidth: 25, [th.breakpoints.up('md')]: { minWidth: '1.32rem', padding: '5px 0', fontSize: '0.93rem' } },
      '& .month': { minWidth: 62 },
      // The way in above the way out.
      '& .time': { minWidth: 52, padding: '4px 2px', fontSize: '0.88rem' },
      '& .month small': { display: 'block', color: p.text.secondary, fontWeight: 400 },
      '& .total': { minWidth: 30, fontWeight: 600 },
      '& .subject': { minWidth: 76, padding: '5px 6px', overflowWrap: 'break-word' },
      '& [data-missing]': { backgroundColor: p.warning.light, color: p.warning.dark },
      '& .name a': { display: 'block', padding: '9px 0', color: 'inherit', fontWeight: 600, textDecoration: 'none' },
      '& .name a:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: 2, borderRadius: 6 },
      // The name stays in sight while the days scroll under it. A long one goes on in a second line.
      '& .name': { textAlign: 'start', position: 'sticky', insetInlineStart: 0, zIndex: 1, minWidth: 'min(33vw, 150px)', padding: '5px 10px' },
      '& tbody .name': { backgroundColor: p.background.paper },
      // Coming is the normal case and stays quiet, so that the other letters are found at a glance.
      '& [data-status=P]': { color: p.text.secondary },
      ...Object.fromEntries(
        Object.entries({ A: 'error', L: 'warning', LATE: 'info' }).map(([k, c]) => [
          `& [data-status=${k}]`,
          { backgroundColor: p[c].light, color: p[c].dark, fontWeight: 700 },
        ]),
      ),
      '& thead [data-off]': { opacity: 1, fontWeight: 400 },
      '& tbody [data-off]': { backgroundColor: th.md.surfaceHigh },
      '& .foot > *': { fontWeight: 700 },
      '@media (hover: hover)': {
        '& .name a:hover': { textDecoration: 'underline' },
        '& tbody tr:hover > :not([data-status=A], [data-status=L], [data-status=LATE])': { backgroundColor: table.hover },
      },
    },
  };
});

const MM = 0.3528; // one point
const WIDTH = { portrait: 186, landscape: 277 }; // mm between the margins of the page
let pen;
const lettersWide = (text, family) => {
  pen ??= document.createElement('canvas').getContext('2d');
  pen.font = `600 100px ${family}`;
  return pen.measureText(text).width / 100;
};

// columns: [{ key, title, small, className, width, least, cell(row), mark(row) → attributes of the cell, off }]
//   width: mm on paper; without it the column shares what is left, `least` mm at least. The one with the class "name" is as wide
//   as the longest name needs; a name that is longer than the page allows gets smaller letters. `to(row)`: the name leads there.
// groups: [{ title, span }] a line above the header (the months of a week between two of them). foot: { key: node }.
// `paperOnly`: the screen shows the same as a list. `portrait`: which way the paper lies.
function RegisterSheet({ title, label = title, columns, rows, foot, groups, portrait = false, paperOnly = false, largest, legend }) {
  const { school } = useAuth();
  const { fontFamily } = useTheme().typography;
  const { style, squeeze, nameWidth } = useMemo(() => {
    const page = paperRows(rows.length + (foot ? 1 : 0), { portrait, largest, high: 23 + (groups ? 5 : 0) });
    const wide = rows.map((r) => lettersWide(r.name, fontFamily) * page.font * MM);
    const most = columns.reduce((left, c) => left - (c.className === 'name' ? 0 : (c.width ?? c.least)), WIDTH[portrait ? 'portrait' : 'landscape']);
    const need = Math.max(24, ...wide) + 3;
    return {
      style: { '--row': `${page.row}mm`, '--font': `${page.font}pt` },
      nameWidth: Math.min(most, need),
      squeeze: wide.map((w) => (w + 3 > most ? Math.max(0.7, (most - 3) / w) : undefined)),
    };
  }, [rows, foot, groups, columns, portrait, largest, fontFamily]);
  const widthOf = (c) => (c.className === 'name' ? nameWidth : c.width);
  const Frame = paperOnly ? 'div' : TableBox;
  return (
    <Frame {...(paperOnly ? { className: 'print-only' } : { tabIndex: 0, role: 'region', 'aria-label': label })}>
      <Table className="paper" style={style} aria-label={label}>
        <colgroup>
          {columns.map((c) => (
            <col key={c.key} style={widthOf(c) ? { '--wide': `${widthOf(c)}mm` } : undefined} />
          ))}
        </colgroup>
        <thead>
          {/* In the header, so that every page says which class and time it is about. */}
          <tr className="paper-head">
            <th colSpan={columns.length}>
              <div>
                <b>{title}</b>
                <span>{school?.name}</span>
              </div>
            </th>
          </tr>
          {groups && (
            <tr>
              {groups.map((g) => (
                <th key={g.key} colSpan={g.span} scope={g.title ? 'colgroup' : undefined} className={g.className}>
                  {g.title}
                </th>
              ))}
            </tr>
          )}
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={c.className} data-off={c.off || undefined} title={c.hint}>
                {c.title}
                {c.small && <small> {c.small}</small>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.studentId ?? r.id}>
              {columns.map((c) =>
                c.className === 'name' ? (
                  <th key={c.key} scope="row" className="name">
                    <span style={squeeze[i] ? { '--squeeze': squeeze[i] } : undefined}>{c.to && !paperOnly ? <Link to={c.to(r)}>{r.name}</Link> : r.name}</span>
                  </th>
                ) : (
                  <td key={c.key} className={c.className} data-off={c.off || undefined} {...c.mark?.(r)}>
                    {c.cell(r)}
                  </td>
                ),
              )}
            </tr>
          ))}
          {foot && (
            <tr className="foot">
              {columns.map((c) => {
                const Cell = c.className === 'name' ? 'th' : 'td';
                return (
                  <Cell key={c.key} scope={Cell === 'th' ? 'row' : undefined} className={c.className} data-off={c.off || undefined}>
                    {foot[c.key]}
                  </Cell>
                );
              })}
            </tr>
          )}
        </tbody>
      </Table>
      {paperOnly && legend && <p className="paper-legend">{legend}</p>}
    </Frame>
  );
}
export default memo(RegisterSheet);
