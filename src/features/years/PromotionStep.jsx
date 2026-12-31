import { memo, useCallback, useMemo, useState } from 'react';
import { Alert, Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../shared/components/ui';
import { I } from '../../theme/icons';
import { Block } from '../../shared/components/pieces';
import { decide, staysInSchool, withoutClass } from './plan';

const ACTIONS = ['promote', 'detain', 'leave', 'graduate'];
const REASONS = ['migrated', 'dropped_out', 'transferred', 'tc_issued', 'other'];

// One box for the action, one for the new class (or the reason for leaving). Used for a whole class and for one child.
// An empty value means that the children of the class differ.
function Decision({ value, targets, onChange, who, mixedLabel }) {
  const { t } = useTranslation();
  const known = targets.some((s) => s.key === value.targetKey);
  const label = (text) => (mixedLabel ? { label: text } : { slotProps: { htmlInput: { 'aria-label': `${who}: ${text}` } } });
  const mixed = mixedLabel && (
    <MenuItem value="" disabled>
      {mixedLabel}
    </MenuItem>
  );
  const box = (text, extra) => {
    const { slotProps, ...rest } = label(text);
    return {
      select: true,
      size: 'small',
      ...rest,
      ...extra,
      slotProps: { ...slotProps, ...(mixedLabel && { select: { displayEmpty: true }, inputLabel: { shrink: true } }) },
    };
  };
  return (
    <>
      <TextField {...box(t('rollover.action'))} value={value.action} onChange={(e) => onChange({ action: e.target.value })}>
        {mixed}
        {ACTIONS.map((a) => (
          <MenuItem key={a} value={a}>
            {t(`rollover.actions.${a}`)}
          </MenuItem>
        ))}
      </TextField>
      {staysInSchool(value) && (
        <TextField
          {...box(t('rollover.target'), { error: !known && !value.targetsDiffer })}
          value={known ? value.targetKey : ''}
          onChange={(e) => onChange({ targetKey: e.target.value })}
        >
          {value.targetsDiffer && mixed}
          {targets.map((s) => (
            <MenuItem key={s.key} value={s.key}>
              {s.name}
            </MenuItem>
          ))}
        </TextField>
      )}
      {value.action === 'leave' && (
        <TextField {...box(t('students.leaveReason'))} value={value.reason ?? ''} onChange={(e) => onChange({ reason: e.target.value })}>
          {mixedLabel && !value.reason && mixed}
          {REASONS.map((r) => (
            <MenuItem key={r} value={r}>
              {t(`students.reasons.${r}`)}
            </MenuItem>
          ))}
        </TextField>
      )}
    </>
  );
}

const COLUMNS = { display: 'grid', gap: 1, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '1fr 1fr', md: '1.2fr 1fr 1fr' }, alignItems: 'center' };

// Memoised: a school can have 1,000+ children, and one change must not draw every box again.
// What helps to decide: how often the child came in the year that ends, and what its marks come to.
const ChildRow = memo(function ChildRow({ p, i, targets, onSet }) {
  const { t } = useTranslation();
  const work = ['attendance', 'result']
    .filter((k) => typeof p[k] === 'number')
    .map((k) => t(`rollover.${k}`, { percent: p[k] }))
    .join(', ');
  return (
    <Box role="group" aria-label={p.studentName} sx={{ ...COLUMNS, py: 1, borderTop: 1, borderColor: 'divider' }}>
      <Box sx={{ gridColumn: { sm: '1 / -1', md: 'auto' }, overflowWrap: 'anywhere' }}>
        <Typography>{p.studentName}</Typography>
        {work && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {work}
          </Typography>
        )}
      </Box>
      <Decision value={p} targets={targets} who={p.studentName} onChange={(patch) => onSet([i], patch)} />
    </Box>
  );
});

const same = (rows, key) => (rows.every((r) => r[key] === rows[0][key]) ? (rows[0][key] ?? null) : undefined);

// One class: what happens to all of its children, and on demand each child.
const sameRows = (a, b) =>
  a.name === b.name && a.targets === b.targets && a.onSet === b.onSet && a.rows.length === b.rows.length && a.rows.every((r, k) => r === b.rows[k]);
const ClassBlock = memo(function ClassBlock({ name, items, rows, targets, onSet }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const action = same(rows, 'action');
  const targetKey = same(rows, 'targetKey');
  const missing = withoutClass(rows, targets).length;
  return (
    <Block as="section" aria-label={name}>
      <Box sx={COLUMNS}>
        <Box sx={{ gridColumn: { sm: '1 / -1', md: 'auto' } }}>
          <Typography variant="h3" component="h2">
            {name}
          </Typography>
          <Typography variant="body2" sx={{ color: missing ? 'error.main' : 'text.secondary' }}>
            {missing ? t('rollover.missingTargets', { count: missing }) : t('classes.studentCount', { count: items.length })}
          </Typography>
        </Box>
        <Decision
          value={{ action: action ?? '', targetKey, targetsDiffer: targetKey === undefined, reason: same(rows, 'reason') }}
          targets={targets}
          mixedLabel={t('rollover.different')}
          onChange={(patch) => onSet(items, patch)}
        />
      </Box>
      <Button size="small" endIcon={open ? <I.up /> : <I.down />} aria-expanded={open} onClick={() => setOpen((o) => !o)} sx={{ mt: 1, ml: -1 }}>
        {t('rollover.singleChildren')}
      </Button>
      {open && items.map((i, k) => <ChildRow key={rows[k].enrollmentId} p={rows[k]} i={i} targets={targets} onSet={onSet} />)}
    </Block>
  );
}, sameRows);

// `help`: what this list is about, when it is not the wizard's.
export default function PromotionStep({ plan, setPlan, help }) {
  const { t } = useTranslation();
  const targets = useMemo(() => plan.sections.filter((s) => s.include), [plan.sections]);
  const groups = useMemo(() => {
    const map = new Map();
    plan.promotions.forEach((p, i) => {
      if (!map.has(p.fromSectionId)) map.set(p.fromSectionId, { name: p.fromSectionName, items: [] });
      map.get(p.fromSectionId).items.push(i);
    });
    return [...map.entries()];
  }, [plan.promotions]);
  const onSet = useCallback(
    (indexes, patch) => {
      const pick = new Set(indexes);
      setPlan((prev) => ({
        ...prev,
        promotions: prev.promotions.map((p, i) => (pick.has(i) ? decide(p, patch) : p)),
      }));
    },
    [setPlan],
  );
  if (!groups.length) return <EmptyState icon="students" title={t('rollover.noStudents')} />;
  const missing = withoutClass(plan.promotions, plan.sections);
  const classes = [...new Set(missing.map((p) => p.fromSectionName))].join(', ');
  return (
    <Stack sx={{ gap: 2 }}>
      <Typography sx={{ color: 'text.secondary' }}>{help || t('rollover.promotionHelp')}</Typography>
      {missing.length > 0 && (
        <Alert severity="warning">
          {t('rollover.missingTargets', { count: missing.length })}: <strong>{classes}</strong>
        </Alert>
      )}
      {groups.map(([sectionId, g]) => (
        <ClassBlock key={sectionId} name={g.name} items={g.items} rows={g.items.map((i) => plan.promotions[i])} targets={targets} onSet={onSet} />
      ))}
    </Stack>
  );
}
