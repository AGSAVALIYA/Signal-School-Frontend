import { memo, useDeferredValue, useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import { Box, Button, Checkbox, FormControlLabel, Grid, InputAdornment, ListItemIcon, Menu, MenuItem, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGetPages, useSend } from '../../api/hooks';
import { api, inYear } from '../../api/client';
import { withKey } from '../../api/once';
import { useAuth } from '../../app/AuthContext';
import { useYear } from '../../app/YearContext';
import { can } from '../../shared/utils/permissions';
import { EmptyState, ListSkeleton, PageHeader, Query, ShowMore } from '../../shared/components/ui';
import DataTable from '../../shared/components/DataTable';
import FloatingButton from '../../shared/components/FloatingButton';
import LongList, { Face } from '../../shared/components/LongList';
import { I } from '../../theme/icons';
import SectionSelect, { useSections } from '../../shared/components/SectionSelect';
import useDebounce from '../../shared/hooks/useDebounce';
import useDesktop from '../../shared/hooks/useDesktop';
import useAdding from '../../shared/hooks/useAdding';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import RollNumbersDialog from './RollNumbersDialog';
import StudentForm from './StudentForm';
import useMyClasses from './useMyClasses';

const STATUSES = ['active', 'left', 'graduated', 'all'];

// The address with other filters; what is empty or the default is left out.
const withFilters = (params, patch) =>
  new URLSearchParams(Object.entries({ ...Object.fromEntries(params), ...patch }).filter(([k, v]) => v && !(k === 'status' && v === 'active')));

// Excel import and download are office work: buttons on a wide screen, a small menu on a phone (two big buttons
// pushed the children off the first screen).
const ExcelButtons = ({ items }) => {
  return items.map(({ key, label, icon, ...props }) => {
    const Icon = I[icon];
    return (
      <Button key={key} startIcon={<Icon />} variant="tonal" sx={{ display: { xs: 'none', sm: 'inline-flex' } }} {...props}>
        {label}
      </Button>
    );
  });
};

function ExcelMenu({ items }) {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState(null);
  if (!items.length) return null;
  return (
    <Box sx={{ display: { xs: 'block', sm: 'none' } }}>
      <Button
        data-find="excel"
        aria-label={t('students.excelMenu')}
        aria-haspopup="menu"
        onClick={(e) => setAnchor(e.currentTarget)}
        startIcon={<I.register />}
      >
        {t('students.excel')}
      </Button>
      <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}>
        {items.map(({ key, label, icon, onClick, ...props }) => {
          const Icon = I[icon];
          return (
            <MenuItem
              key={key}
              sx={{ minHeight: 48 }}
              onClick={() => {
                setAnchor(null);
                onClick?.();
              }}
              {...props}
            >
              <ListItemIcon>
                <Icon />
              </ListItemIcon>
              {label}
            </MenuItem>
          );
        })}
      </Menu>
    </Box>
  );
}

const NO_BREAK = { whiteSpace: 'nowrap' };

// `inClass`: one class is chosen, so its name is not repeated on every line.
// `studying`: the list of children in class now. Someone who will finish in spring is still one of them.
const StudentRow = memo(function StudentRow({ s, showToday, studying, inClass, t }) {
  const { sectionName, rollNumber } = s.enrollment || {};
  const roll = rollNumber && `${t('students.fields.rollNumber')} ${rollNumber}`;
  const where = inClass || !sectionName ? roll : roll ? t('students.rollIn', { class: sectionName, roll: rollNumber }) : sectionName;
  return (
    <RouterLink className="row" to={`/students/${s.id}`}>
      <Face name={s.name} src={s.thumbUrl} />
      <span className="main">
        <b>{s.name}</b>{' '}
        <small>
          {where && `${where}, `}
          <span style={NO_BREAK}>GR {s.grNumber}</span>
        </small>
      </span>
      {s.status !== 'active' && !studying ? (
        <small>{t(`students.statuses.${s.status}`)}</small>
      ) : (
        // Before attendance is taken there is nothing to say; "not marked" on every line would only be in the way.
        showToday &&
        s.todayStatus && (
          <span className="day" data-status={s.todayStatus}>
            {t(`attendance.status.${s.todayStatus}`)}
          </span>
        )
      )}
    </RouterLink>
  );
});

// The same children as a table, on a computer. In a list over all years there is no "today".
function StudentTable({ rows, showToday, inClass, sort, onSort }) {
  const { t } = useTranslation();
  const others = rows.some((s) => s.status !== 'active');
  return (
    <DataTable
      label={t('nav.students')}
      rows={rows}
      to={(s) => `/students/${s.id}`}
      sort={sort}
      onSort={onSort}
      columns={[
        {
          key: 'name',
          title: t('common.name'),
          sort: 'name',
          cell: (s) => (
            <>
              <Face name={s.name} src={s.thumbUrl} />
              <b>{s.name}</b>
            </>
          ),
        },
        { key: 'gr', title: t('students.gr'), sort: 'gr', short: true, cell: (s) => s.grNumber },
        !inClass && { key: 'class', title: t('students.fields.class'), sort: 'class', short: true, cell: (s) => s.enrollment?.sectionName },
        { key: 'roll', title: t('students.fields.rollNumber'), short: true, num: true, cell: (s) => s.enrollment?.rollNumber },
        { key: 'parent', title: t('students.parent'), cell: (s) => s.guardianName },
        showToday && {
          key: 'today',
          title: t('nav.today'),
          short: true,
          cell: (s) =>
            s.todayStatus && (
              <span className="day" data-status={s.todayStatus}>
                {t(`attendance.status.${s.todayStatus}`)}
              </span>
            ),
        },
        others && { key: 'status', title: t('common.status'), short: true, cell: (s) => t(`students.statuses.${s.status}`) },
      ]}
    />
  );
}

const SORTS = ['name', 'gr', 'class'];

export default function StudentListPage() {
  const { t } = useTranslation();
  const notify = useNotify();
  const { role, access } = useAuth();
  const { readOnly, isPast } = useYear();
  const { ids, none, mine, loading: findingClass } = useMyClasses();
  const run = useAction();
  const desktop = useDesktop();
  const [adding, setAdding] = useAdding();
  const [more, setMore] = useState(false);
  const [numbering, setNumbering] = useState(false);

  // The filters live in the address: going back from a child, reloading or sharing the link shows the same list.
  // A tapped filter answers at once from `tapped`; the router applies the address only after drawing the whole page again.
  const navigate = useNavigate();
  const [address, setAddress] = useSearchParams();
  const [tapped, setTapped] = useState(null);
  const params = tapped?.from === address ? tapped.to : address;
  // A teacher with one class starts with its children; "All" shows the school.
  const own = ids.length === 1 && !params.get('q') ? ids[0] : null;
  const sectionId = params.get('sectionId') === 'all' ? null : Number(params.get('sectionId')) || own;
  const status = STATUSES.includes(params.get('status')) ? params.get('status') : 'active';
  const allYears = params.get('allYears') === 'true';
  const search = params.get('q') || '';
  // As the server orders them on its own: like the register, or by name when the list goes over all years.
  const sort = SORTS.includes(params.get('sort'))
    ? { by: params.get('sort'), dir: params.get('dir') === 'desc' ? 'desc' : 'asc' }
    : { by: allYears ? 'name' : 'class', dir: 'asc' };
  const show = (to) => setAddress(to, { replace: true, preventScrollReset: true });
  const change = (patch) => {
    const to = withFilters(params, patch);
    setTapped({ from: address, to });
    show(to);
  };
  const [typed, setTyped] = useState(search);
  const settled = useDebounce(typed.trim());
  useEffect(() => {
    if (settled !== search) show(withFilters(params, { q: settled }));
  }, [settled]); // eslint-disable-line react-hooks/exhaustive-deps
  // Searching all years is mostly for children who left, so it widens the default "Studying" filter (and back).
  const toggleAllYears = (on) =>
    change({ allYears: on ? 'true' : '', status: on && status === 'active' ? 'all' : !on && status === 'all' ? 'active' : status });
  const open = more || allYears || status !== 'active'; // a filter that is in use is never hidden
  const extra = { display: { xs: open ? 'block' : 'none', md: 'block' } };
  const filtered = Boolean(search || sectionId || allYears || status !== 'active');
  const clear = () => {
    setTyped('');
    change({ q: '', sectionId: own ? 'all' : '', status: '', allYears: '' });
  };

  const query = useGetPages(
    '/students',
    {
      sectionId: (!allYears && sectionId) || undefined,
      q: search || undefined,
      status,
      allYears: String(allYears),
      ...(desktop && params.has('sort') && { sort: sort.by, dir: sort.dir }),
    },
    { enabled: !findingClass || params.has('sectionId') }, // the teacher's own class first, not the whole school and then the class
  );
  // The rows follow the tapped filter a moment later, so that the filter itself answers at once.
  const showToday = useDeferredValue(!allYears && !isPast);
  const studying = useDeferredValue(status === 'active');
  const canAdd = can(access, 'students.write') && !readOnly && !none;
  // Sent again after a lost answer, the server returns the child it already added. What was corrected in the form
  // meanwhile is then saved as a change.
  const lost = useRef({});
  const addChild = async ({ body, key, year }) => {
    const repeated = lost.current.key === key && lost.current.body !== JSON.stringify(body);
    try {
      const added = await api.post('/students', body, withKey(key, inYear(year)));
      const { grNumber, ...rest } = body;
      return repeated ? await api.patch(`/students/${added.data.id}`, grNumber ? body : rest, inYear(year)) : added;
    } catch (err) {
      if (err.code === 'NETWORK' && !repeated) lost.current = { key, body: JSON.stringify(body) };
      throw err;
    }
  };
  const create = useSend(addChild, { invalidate: ['/students', '/sections', '/today', '/attendance', '/dashboard', '/marks'] });
  // One class on the screen that this person looks after: its roll numbers can be given here.
  const { sections } = useSections();
  const oneClass = canAdd && !allYears && sectionId && mine(sectionId) ? sections.find((s) => s.id === sectionId) : null;
  const add = { variant: 'contained', startIcon: <I.addPerson />, onClick: () => setAdding(true), children: t('students.add') };
  // An empty list has its buttons in the middle of the screen; the floating one would cover them.
  const floating = canAdd && !(query.data && !query.data.data.length);
  const excel = [
    can(access, 'students.import') && !readOnly && { key: 'import', icon: 'upload', label: t('import.title'), component: RouterLink, to: '/students/import' },
    role !== 'teacher' && {
      key: 'export',
      'data-find': 'excel',
      icon: 'download',
      label: t('common.downloadExcel'),
      // The same children as on the screen.
      onClick: () =>
        run(() => api.download('/students-export', { sectionId: (!allYears && sectionId) || undefined, q: search || undefined, status }, 'students.xlsx')),
    },
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title={t('nav.students')}
        subtitle={query.data?.meta ? t('students.count', { count: query.data.meta.total }) : undefined}
        help={t('help.students')}
        aside={<ExcelMenu items={excel} />}
        actions={
          (canAdd || excel.length > 0) && (
            <>
              {canAdd && <Button {...add} sx={{ display: { xs: 'none', sm: 'inline-flex' } }} />}
              <ExcelButtons items={excel} />
            </>
          )
        }
      />
      <Grid container spacing={1.25} sx={{ mb: 2, alignItems: 'center' }}>
        <Grid size={{ xs: 12, md: 'grow' }}>
          <TextField
            type="search"
            placeholder={t('students.searchPlaceholder')}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            slotProps={{
              htmlInput: { 'aria-label': t('common.search'), enterKeyHint: 'search' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <I.search />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 2.5 }} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <SectionSelect
            allowAll
            className={sectionId ? 'pill used' : 'pill'}
            value={sectionId}
            onChange={(v) => change({ sectionId: v ? String(v) : own ? 'all' : '' })}
            disabled={allYears}
          />
          {/* Phones: name and class are enough for most days, the other filters open on demand. */}
          <Button
            aria-expanded={open}
            onClick={() => setMore(!open)}
            startIcon={<I.filter />}
            sx={{ display: { md: 'none' }, flexShrink: 0, bgcolor: open ? 'action.selected' : undefined }}
          >
            {t('students.moreFilters')}
          </Button>
        </Grid>
        <Grid size={{ xs: 6, md: 2 }} sx={extra}>
          <TextField
            select
            className={status === 'active' ? 'pill' : 'pill used'}
            label={t('common.status')}
            value={status}
            onChange={(e) => change({ status: e.target.value })}
          >
            {STATUSES.map((s) => (
              <MenuItem key={s} value={s}>
                {s === 'all' ? t('common.all') : t(`students.statuses.${s}`)}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid size={{ xs: 6, md: 'auto' }} sx={extra}>
          <FormControlLabel control={<Checkbox checked={allYears} onChange={(e) => toggleAllYears(e.target.checked)} />} label={t('students.allYears')} />
        </Grid>
      </Grid>
      <Query q={query} loading={<ListSkeleton />}>
        {({ data }) =>
          data.length ? (
            // Another filter is loading: the old rows stay, but look (and are) out of reach.
            <Box sx={query.isPlaceholderData ? { opacity: 0.5, pointerEvents: 'none' } : undefined} aria-busy={query.isPlaceholderData}>
              {desktop ? (
                <StudentTable
                  rows={data}
                  inClass={Boolean(sectionId) && !allYears}
                  sort={sort}
                  onSort={(by, dir) => change({ sort: by, dir: dir === 'desc' ? dir : '' })}
                  showToday={showToday && data.some((s) => s.todayStatus)}
                />
              ) : (
                <LongList>
                  {data.map((s) => (
                    <StudentRow key={s.id} s={s} showToday={showToday} studying={studying} inClass={Boolean(sectionId) && !allYears} t={t} />
                  ))}
                </LongList>
              )}
              <ShowMore q={query} />
              {oneClass && (
                <Button data-find="rolls" startIcon={<I.numbers />} onClick={() => setNumbering(true)} sx={{ mt: 1.5, ml: -0.5 }}>
                  {t('rolls.button')}
                </Button>
              )}
            </Box>
          ) : filtered ? (
            <EmptyState
              icon="search"
              title={t('students.noMatch')}
              text={t('students.noMatchText')}
              action={
                <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <Button variant="tonal" onClick={clear}>
                    {t('students.clearFilters')}
                  </Button>
                  {canAdd && <Button {...add} sx={{ display: { sm: 'none' } }} />}
                </Stack>
              }
            />
          ) : (
            <EmptyState
              icon="students"
              title={t('students.noneYet')}
              text={canAdd ? t('students.noneYetText') : undefined}
              action={canAdd && <Button {...add} sx={{ display: { sm: 'none' } }} />}
            />
          )
        }
      </Query>
      {floating && <FloatingButton icon="addPerson" label={t('students.add')} onClick={() => setAdding(true)} />}
      {numbering && oneClass && <RollNumbersDialog section={oneClass} onClose={() => setNumbering(false)} />}
      {adding && (
        <StudentForm
          sectionId={sectionId}
          onClose={() => setAdding(false)}
          onSubmit={async (body, key, year) => {
            const { data } = await create.mutateAsync({ body, key, year });
            notify.success(t('students.created', { name: data.name, gr: data.grNumber }));
            // Not in this list, which shows the children of the running year: the child's page says when it starts.
            if (year) navigate(`/students/${data.id}`);
          }}
        />
      )}
    </>
  );
}
