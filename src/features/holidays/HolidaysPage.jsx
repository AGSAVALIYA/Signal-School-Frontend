import { useState } from 'react';
import dayjs from 'dayjs';
import { Link as RouterLink } from 'react-router';
import { Alert, Box, Button, Card, Chip, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useYear } from '../../app/YearContext';
import { EmptyState, PageHeader, Query, SectionTitle } from '../../shared/components/ui';
import { useNotify, useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { fmtDate, todayISO } from '../../shared/utils/format';
import { useIcons } from '../../theme/LookContext';
import { groupDays } from './groupDays';

const TYPES = ['holiday', 'exam', 'event'];
const TONE = { holiday: 'success', exam: 'warning', event: 'info' };
const MAX_DAYS = 120;
// The calendar decides who is asked for attendance, so the screens that show it are refreshed too.
const INV = ['/holidays', '/today', '/attendance', '/dashboard'];
const EMPTY = { date: '', endDate: '', name: '', type: 'holiday' };

function AddForm({ from, to, yearName }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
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
      notify.success(t(meta.created < days ? 'holidays.addedSome' : 'holidays.added', { count: meta.created }));
      setForm({ ...EMPTY, type });
    } catch (err) {
      if (err.code === 'DUPLICATE') setErrors({ date: t('holidays.taken') });
      else notify.error(err);
    }
  };

  const field = (k) => ({ value: form[k], onChange: (e) => set({ [k]: e.target.value }), error: Boolean(errors[k]), helperText: errors[k] });
  const day = { type: 'date', slotProps: { inputLabel: { shrink: true }, htmlInput: { min: from, max: to } } };
  return (
    <Card sx={{ p: 2, mb: 3 }}>
      <Box
        component="form"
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
        <Button type="submit" variant="contained" disabled={add.isPending} sx={{ minWidth: 120, minHeight: { lg: 56 } }}>
          {add.isPending ? t('common.saving') : t('common.add')}
        </Button>
      </Box>
    </Card>
  );
}

function Rows({ groups, onDelete, deleting }) {
  const { t } = useTranslation();
  const I = useIcons();
  return (
    <Card>
      {groups.map((g) => (
        <Stack
          key={g.ids[0]}
          direction="row"
          sx={{ gap: 1.5, alignItems: 'center', pl: 2, pr: 1, py: 1, borderBottom: 1, borderColor: 'divider', '&:last-of-type': { borderBottom: 0 } }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{g.name}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
              {g.ids.length > 1
                ? `${fmtDate(g.from)} – ${fmtDate(g.to)} · ${t('holidays.days', { count: g.ids.length })}`
                : `${fmtDate(g.from)} · ${t(`days.${dayjs(g.from).day()}`)}`}
            </Typography>
          </Box>
          <Chip size="small" variant="outlined" color={TONE[g.type]} label={t(`holidays.types.${g.type}`)} />
          {onDelete && (
            <IconButton aria-label={`${t('common.delete')}: ${g.name}`} disabled={deleting} onClick={() => onDelete(g)}>
              <I.delete />
            </IconButton>
          )}
        </Stack>
      ))}
    </Card>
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
      <PageHeader icon="holidays" title={t('nav.holidays')} subtitle={t('holidays.subtitle')} />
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
                <Box>
                  <SectionTitle>{t('holidays.upcoming')}</SectionTitle>
                  <Rows groups={upcoming} {...list} />
                </Box>
              )}
              {past.length > 0 && (
                <Box>
                  <SectionTitle>{t('holidays.past')}</SectionTitle>
                  <Rows groups={past} {...list} />
                </Box>
              )}
            </Stack>
          ) : (
            <EmptyState icon="holidays" title={t('holidays.none')} text={readOnly ? undefined : t('holidays.noneText')} />
          );
        }}
      </Query>
      <Alert
        severity="info"
        sx={{ mt: 3 }}
        action={
          <Button color="inherit" component={RouterLink} to="/school">
            {t('common.open')}
          </Button>
        }
      >
        {t('holidays.weeklyHint')}
      </Alert>
    </>
  );
}
