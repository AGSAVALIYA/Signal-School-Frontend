import { useState } from 'react';
import dayjs from 'dayjs';
import { Box, Button, IconButton, MenuItem, Stack, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useYear } from '../../app/YearContext';
import { EmptyState, PageHeader, Query } from '../../shared/components/ui';
import DataTable from '../../shared/components/DataTable';
import { BESIDE } from '../../shared/components/fields';
import { Row, Rows, Section } from '../../shared/components/pieces';
import useDesktop from '../../shared/hooks/useDesktop';
import { useNotify, useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { fmtDate, fmtDay, todayISO } from '../../shared/utils/format';
import { I } from '../../theme/icons';
import { groupDays } from './groupDays';

const TYPES = ['holiday', 'exam', 'event'];
const MAX_DAYS = 120;
// The calendar decides who is asked for attendance, so the screens that show it are refreshed too.
const INV = ['/holidays', '/today', '/attendance', '/dashboard'];
const EMPTY = { date: '', endDate: '', name: '', type: 'holiday' };

function AddForm({ from, to, yearName }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  useUnsaved(Boolean(form.date || form.endDate || form.name));
  const add = useSend((body) => api.post('/holidays', body), { invalidate: INV });
  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors({});
  };
  const outside = (d) => d < from || d > to;

  const submit = async (e) => {
    e.preventDefault();
    const { date, endDate, name, type } = form;
    const days = endDate ? dayjs(endDate).diff(date, 'day') + 1 : 1;
    const found = {
      ...(!date ? { date: t('fieldErrors.REQUIRED') } : outside(date) && { date: t('holidays.outsideYear', { name: yearName }) }),
      ...(endDate &&
        (endDate < date
          ? { endDate: t('fieldErrors.END_BEFORE_START') }
          : outside(endDate)
            ? { endDate: t('holidays.outsideYear', { name: yearName }) }
            : days > MAX_DAYS && { endDate: t('holidays.tooLong') })),
      ...(!name.trim() && { name: t('fieldErrors.REQUIRED') }),
    };
    setErrors(found);
    if (Object.keys(found).length) return;
    try {
      const { meta } = await add.mutateAsync({ date, endDate: endDate || null, name: name.trim(), type });
      const added = t(meta.created < days ? 'holidays.addedSome' : 'holidays.added', { count: meta.created });
      if (meta.attendanceTaken) notify.info(`${added} ${t('holidays.hadAttendance')}`);
      else notify.success(added);
      setForm({ ...EMPTY, type });
    } catch (err) {
      if (err.code === 'DUPLICATE') setErrors({ date: t('holidays.taken') });
      else notify.error(err);
    }
  };

  const field = (k) => ({ value: form[k], onChange: (e) => set({ [k]: e.target.value }), error: Boolean(errors[k]), helperText: errors[k] });
  const day = { type: 'date', slotProps: { inputLabel: { shrink: true }, htmlInput: { min: from, max: to } } };
  return (
    <Section form title={t('holidays.addTitle')} sx={{ mb: 3 }}>
      <Box
        component="form"
        data-find="add-holiday"
        onSubmit={submit}
        noValidate
        sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: '1fr 1fr 1.4fr 1.2fr auto' }, alignItems: 'start' }}
      >
        <TextField label={t('holidays.firstDay')} {...field('date')} {...day} />
        <TextField label={t('holidays.lastDay')} {...field('endDate')} {...day} helperText={errors.endDate || t('holidays.lastDayHelp')} />
        <TextField label={t('holidays.name')} {...field('name')} />
        <TextField select label={t('holidays.type')} {...field('type')} helperText={t(`holidays.typeHelp.${form.type}`)}>
          {TYPES.map((v) => (
            <MenuItem key={v} value={v}>
              {t(`holidays.types.${v}`)}
            </MenuItem>
          ))}
        </TextField>
        <Button type="submit" variant="contained" disabled={add.isPending} sx={{ minWidth: 120, minHeight: 54, mt: { lg: BESIDE.mt } }}>
          {add.isPending ? t('common.saving') : t('common.add')}
        </Button>
      </Box>
    </Section>
  );
}

function Days({ groups, onDelete, deleting, title }) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  if (desktop)
    return (
      <DataTable
        label={title}
        rows={groups.map((g) => ({ ...g, id: g.ids[0] }))}
        columns={[
          { key: 'name', title: t('holidays.name'), cell: (g) => <b data-find={`holiday-${g.from}`}>{g.name}</b> },
          { key: 'from', title: t('holidays.firstDay'), cell: (g) => fmtDay(g.from) },
          {
            key: 'to',
            title: t('holidays.lastDay'),
            cell: (g) => g.ids.length > 1 && `${fmtDay(g.to)} (${t('holidays.days', { count: g.ids.length })})`,
          },
          { key: 'type', title: t('holidays.type'), short: true, cell: (g) => t(`holidays.types.${g.type}`) },
          onDelete && {
            key: 'delete',
            title: <span className="spoken">{t('common.delete')}</span>,
            short: true,
            cell: (g) => (
              <IconButton aria-label={`${t('common.delete')}: ${g.name}`} disabled={deleting} onClick={() => onDelete(g)}>
                <I.delete />
              </IconButton>
            ),
          },
        ]}
      />
    );
  return (
    <Rows>
      {groups.map((g) => (
        <Row
          key={g.ids[0]}
          data-find={`holiday-${g.from}`}
          title={g.name}
          detail={g.ids.length > 1 ? `${fmtDate(g.from)} – ${fmtDate(g.to)} (${t('holidays.days', { count: g.ids.length })})` : fmtDay(g.from)}
          end={g.type !== 'holiday' && t(`holidays.types.${g.type}`)}
        >
          {onDelete && (
            <IconButton aria-label={`${t('common.delete')}: ${g.name}`} disabled={deleting} onClick={() => onDelete(g)}>
              <I.delete />
            </IconButton>
          )}
        </Row>
      ))}
    </Rows>
  );
}

export default function HolidaysPage() {
  const { t } = useTranslation();
  const { selected, readOnly } = useYear();
  const from = selected?.startDate || dayjs().startOf('year').format('YYYY-MM-DD');
  const to = selected?.endDate || dayjs().endOf('year').format('YYYY-MM-DD');
  const q = useGet('/holidays', { from, to });
  const run = useAction();
  const confirm = useConfirm();
  const remove = useSend((ids) => api.delete(`/holidays?ids=${ids.join(',')}`), { invalidate: INV });
  const onDelete = async (g) =>
    (await confirm({
      title: t('holidays.deleteConfirm', { name: g.name }),
      text: g.type === 'holiday' ? t('holidays.deleteText', { count: g.ids.length }) : g.ids.length > 1 ? t('holidays.days', { count: g.ids.length }) : null,
      danger: true,
      confirmLabel: t('common.delete'),
    })) && run(() => remove.mutateAsync(g.ids), t('common.saved'));

  return (
    <>
      <PageHeader title={t('nav.holidays')} subtitle={t('holidays.subtitle')} />
      {!readOnly && <AddForm key={selected?.id} from={from} to={to} yearName={selected?.name ?? dayjs(from).year()} />}
      <Query q={q}>
        {({ data }) => {
          const groups = groupDays(data);
          const today = todayISO();
          const upcoming = groups.filter((g) => g.to >= today);
          const past = groups.filter((g) => g.to < today).reverse();
          const list = { onDelete: readOnly ? null : onDelete, deleting: remove.isPending };
          return groups.length ? (
            <Stack sx={{ gap: 3 }}>
              {upcoming.length > 0 && (
                <Section title={t('holidays.upcoming')}>
                  <Days groups={upcoming} title={t('holidays.upcoming')} {...list} />
                </Section>
              )}
              {past.length > 0 && (
                <Section title={t('holidays.past')}>
                  <Days groups={past} title={t('holidays.past')} {...list} />
                </Section>
              )}
            </Stack>
          ) : (
            <EmptyState icon="holidays" title={t('holidays.none')} text={readOnly ? undefined : t('holidays.noneText')} />
          );
        }}
      </Query>
      <Box sx={{ mt: 3 }}>
        <Rows>
          <Row to="/school" icon="classes" title={t('school.weeklyOffs')} detail={t('holidays.weeklyHint')} />
        </Rows>
      </Box>
    </>
  );
}
