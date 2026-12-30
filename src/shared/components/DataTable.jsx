import { useTranslation } from 'react-i18next';
import { alpha, styled } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router';
import { I } from '../../theme/icons';
import { TableBox } from './pieces';

// A list on a computer: a real table with a header that stays in sight (in a narrow window it can be pushed sideways instead),
// a line between all rows and one between all columns.
// Phones show the same list as <Rows>; `useDesktop()` says which.
//   <DataTable label="Students" rows={children} to={(s) => `/students/${s.id}`}
//     columns={[{ key: 'name', title: 'Name', sort: 'name', cell: (s) => <b>{s.name}</b> }, { key: 'gr', title: 'GR', num: true, cell: … }]} />
// A click anywhere on a row follows the link in its first cell. `wait(row)`: something is still to be done there (amber).
// `sort` ({ by, dir }) and `onSort(by, dir)`: the columns that have a `sort` can be tapped; the server sorts.
const Box = styled(TableBox)(({ theme: th }) => ({ [th.breakpoints.up('lg')]: { overflow: 'clip' } }));
const Table = styled('table')(({ theme: th }) => {
  const { line, head } = th.table;
  return {
    width: '100%',
    borderCollapse: 'separate',
    borderSpacing: 0,
    lineHeight: 1.35,
    '& th, & td': { padding: '9px 16px', textAlign: 'start', borderBottom: line, borderInlineEnd: line, overflowWrap: 'anywhere' },
    '& th:last-child, & td:last-child': { borderInlineEnd: 0 },
    '& tbody tr:last-child > *': { borderBottom: 0 },
    '& thead th': { ...head, position: 'sticky', top: 68, zIndex: 2, height: 52, boxSizing: 'border-box', whiteSpace: 'nowrap' },
    '& thead th:has(button)': { padding: 0 },
    '& thead button': {
      display: 'flex',
      alignItems: 'center',
      gap: 4,
      width: '100%',
      minHeight: 51,
      padding: '9px 12px 9px 16px',
      border: 0,
      background: 'none',
      font: 'inherit',
      color: 'inherit',
      cursor: 'pointer',
      '& svg': { fontSize: 20, opacity: 0.55 },
      '@media (hover: hover)': { '&:hover': { backgroundColor: alpha(th.md.primary, 0.1) } },
      '&:hover svg, &[data-on] svg': { opacity: 1 },
      '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: -3 },
    },
    '& tbody th': { fontWeight: 400 },
    '& tbody tr': { height: 60 },
    '& tbody tr[data-opens]': {
      cursor: 'pointer',
      '@media (hover: hover)': { '&:hover > *': { backgroundColor: th.table.hover } },
      '&:active > *': { backgroundColor: th.md.primaryContainer },
    },
    '& tbody tr[data-wait] > *': { backgroundColor: th.palette.warning.light, color: th.palette.warning.dark },
    '& .open': {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      minHeight: 44,
      color: 'inherit',
      textDecoration: 'none',
      fontWeight: 600,
      overflowWrap: 'anywhere',
    },
    '& .open b': { fontWeight: 'inherit' },
    '& .open:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: 3, borderRadius: 8 },
    '& .num': { textAlign: 'end', fontVariantNumeric: 'tabular-nums' },
    '& .short': { width: '1%', whiteSpace: 'nowrap' },
    '& .quiet': { color: th.palette.text.secondary },
    '& .tag': {
      display: 'inline-block',
      padding: '3px 10px',
      marginInlineEnd: 6,
      borderRadius: 12,
      fontWeight: 600,
      whiteSpace: 'nowrap',
      backgroundColor: th.palette.warning.light,
      color: th.palette.warning.dark,
    },
    // A child's day in one word; what is not the normal case stands out.
    '& .day': { fontWeight: 600, color: th.palette.success.main },
    ...Object.fromEntries(
      Object.entries({ A: 'error', L: 'warning', LATE: 'info' }).map(([k, c]) => [
        `& .day[data-status=${k}]`,
        { padding: '3px 10px', borderRadius: 12, backgroundColor: th.palette[c].light, color: th.palette[c].dark },
      ]),
    ),
    '& .face': {
      position: 'relative',
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      width: 42,
      height: 42,
      borderRadius: '50%',
      overflow: 'hidden',
      backgroundColor: th.md.primaryContainer,
      color: th.md.onPrimaryContainer,
      fontWeight: 700,
      '& img': { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' },
    },
  };
});

// The row is as good as its link, also with Ctrl or the middle button of the mouse.
const follow = (e) => {
  if (e.target.closest('a, button') || String(window.getSelection())) return;
  const { ctrlKey, metaKey, shiftKey } = e;
  e.currentTarget.querySelector('.open').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey }));
};

function Head({ c, sort, onSort }) {
  const kind = [c.num && 'num', c.short && 'short'].filter(Boolean).join(' ') || undefined;
  if (!c.sort)
    return (
      <th scope="col" className={kind}>
        {c.title}
      </th>
    );
  const on = sort?.by === c.sort;
  const Icon = !on ? I.unfold : sort.dir === 'desc' ? I.sortDown : I.sortUp;
  return (
    <th scope="col" className={kind} aria-sort={on ? (sort.dir === 'desc' ? 'descending' : 'ascending') : 'none'}>
      <button type="button" data-on={on || undefined} onClick={() => onSort(c.sort, on && sort.dir !== 'desc' ? 'desc' : 'asc')}>
        {c.title}
        <Icon />
      </button>
    </th>
  );
}

export default function DataTable({ label, columns, rows, to, wait, sort, onSort, rowKey = 'id' }) {
  const { t } = useTranslation();
  const shown = columns.filter(Boolean);
  return (
    <Box>
      <Table aria-label={label}>
        <thead>
          <tr>
            {shown.map((c) => (
              <Head key={c.key} c={c} sort={sort} onSort={onSort} />
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const link = to?.(r);
            return (
              <tr key={r[rowKey]} data-opens={link ? '' : undefined} data-wait={wait?.(r) ? '' : undefined} onClick={link ? follow : undefined}>
                {shown.map((c, i) => {
                  const Cell = i ? 'td' : 'th';
                  const content = c.cell(r, t);
                  return (
                    <Cell
                      key={c.key}
                      scope={i ? undefined : 'row'}
                      className={[c.num && 'num', c.short && 'short', c.quiet && 'quiet'].filter(Boolean).join(' ') || undefined}
                    >
                      {i || !link ? (
                        content
                      ) : (
                        <RouterLink className="open" to={link}>
                          {content}
                        </RouterLink>
                      )}
                    </Cell>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </Table>
    </Box>
  );
}
