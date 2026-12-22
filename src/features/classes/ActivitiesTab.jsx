import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  Checkbox,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useGetPages, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useYear } from '../../app/YearContext';
import AppDialog from '../../shared/components/AppDialog';
import { EmptyState, ListSkeleton, Query, ShowMore } from '../../shared/components/ui';
import SectionSelect from '../../shared/components/SectionSelect';
import useDebounce from '../../shared/hooks/useDebounce';
import { useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useIcons } from '../../theme/LookContext';
import AddInline from './AddInline';
import NameDialog from './NameDialog';
import { INV } from './shared';

// Which children take part. The choice covers the whole school: searching or changing the class never loses a tick.
function MembersDialog({ group, onClose }) {
  const { t } = useTranslation();
  const I = useIcons();
  const run = useAction();
  const [sectionId, setSectionId] = useState(null);
  const [text, setText] = useState('');
  const search = useDebounce(text.trim());
  const students = useGetPages('/students', { status: 'active', sectionId: sectionId || undefined, q: search || undefined });
  const current = useGet(`/activities/${group.id}/members`);
  const [picked, setPicked] = useState(null);
  const save = useSend((enrollmentIds) => api.put(`/activities/${group.id}/members`, { enrollmentIds }), { invalidate: INV });
  const ids = picked ?? new Set(current.data?.data);
  const change = (list, on) => {
    const next = new Set(ids);
    list.forEach((id) => (on ? next.add(id) : next.delete(id)));
    setPicked(next);
  };
  return (
    <AppDialog onClose={onClose} unsaved={Boolean(picked)} aria-labelledby="members-title">
      <DialogTitle id="members-title" sx={{ pb: 1 }}>
        {t('classes.members', { name: group.name })}
        {current.data && (
          <Typography role="status" sx={{ color: 'text.secondary' }}>
            {t('classes.chosen', { count: ids.size })}
          </Typography>
        )}
      </DialogTitle>
      <Stack direction="row" sx={{ gap: 1, px: 3, pb: 1.5, flexWrap: 'wrap' }}>
        <TextField
          size="small"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('common.search')}
          sx={{ flex: '3 1 200px' }}
          slotProps={{
            htmlInput: { 'aria-label': t('common.search'), type: 'search' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <I.search />
                </InputAdornment>
              ),
            },
          }}
        />
        <SectionSelect allowAll value={sectionId} onChange={setSectionId} size="small" sx={{ flex: '2 1 150px' }} />
      </Stack>
      <DialogContent dividers sx={{ minHeight: 240 }}>
        {/* The present members must be known first: saving without them would remove them all. */}
        <Query q={current} loading={<ListSkeleton rows={4} />}>
          {() => (
            <Query q={students} loading={<ListSkeleton rows={4} />}>
              {({ data }) => {
                const rows = data.filter((s) => s.enrollment?.id);
                const shown = rows.map((s) => s.enrollment.id);
                const all = shown.length > 0 && shown.every((id) => ids.has(id));
                return rows.length ? (
                  <>
                    <Button size="small" onClick={() => change(shown, !all)} sx={{ ml: -1 }}>
                      {t(all ? 'classes.unchooseShown' : 'classes.chooseShown')}
                    </Button>
                    {rows.map((s) => (
                      <FormControlLabel
                        key={s.id}
                        sx={{ display: 'flex', minHeight: 44 }}
                        control={<Checkbox checked={ids.has(s.enrollment.id)} onChange={(e) => change([s.enrollment.id], e.target.checked)} />}
                        label={`${s.name} · ${s.enrollment.sectionName || ''}`}
                      />
                    ))}
                    <ShowMore q={students} />
                  </>
                ) : (
                  <EmptyState icon="students" title={t('students.none')} />
                );
              }}
            </Query>
          )}
        </Query>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button
          variant="contained"
          disabled={!picked || save.isPending}
          onClick={async () => (await run(() => save.mutateAsync([...ids]), t('common.saved'))) && onClose()}
        >
          {save.isPending ? t('common.saving') : t('common.save')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}

export default function ActivitiesTab() {
  const { t } = useTranslation();
  const I = useIcons();
  const run = useAction();
  const confirm = useConfirm();
  const { readOnly } = useYear();
  const [members, setMembers] = useState(null);
  const [editing, setEditing] = useState(null);
  const q = useGet('/activities');
  const add = useSend((name) => api.post('/activities', { name }), { invalidate: INV });
  const rename = useSend(({ id, name }) => api.patch(`/activities/${id}`, { name }), { invalidate: INV });
  const remove = useSend((id) => api.delete(`/activities/${id}`), { invalidate: INV });
  return (
    <Stack sx={{ gap: 2 }}>
      <Typography sx={{ color: 'text.secondary' }}>{t('classes.activitiesHelp')}</Typography>
      {!readOnly && (
        <Card sx={{ p: 2 }}>
          <AddInline label={t('classes.activityName')} onAdd={add.mutateAsync} />
        </Card>
      )}
      <Query q={q}>
        {({ data }) =>
          data.length ? (
            <Card>
              {data.map((g) => {
                const count = t('classes.memberCount', { count: g.memberCount });
                return (
                  <Stack
                    key={g.id}
                    direction="row"
                    sx={{ gap: 0.5, alignItems: 'center', flexWrap: 'wrap', pl: 2, pr: 1, py: 1, borderBottom: 1, borderColor: 'divider' }}
                  >
                    <Typography sx={{ flex: '1 1 140px', fontWeight: 600, overflowWrap: 'anywhere' }}>{g.name}</Typography>
                    {readOnly ? (
                      <Typography sx={{ color: 'text.secondary' }}>{count}</Typography>
                    ) : (
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Button size="small" variant="outlined" startIcon={<I.students />} onClick={() => setMembers(g)} aria-label={`${g.name}: ${count}`}>
                          {count}
                        </Button>
                        <IconButton aria-label={t('classes.renameOf', { name: g.name })} onClick={() => setEditing(g)}>
                          <I.edit />
                        </IconButton>
                        <IconButton
                          aria-label={`${t('common.delete')}: ${g.name}`}
                          disabled={remove.isPending}
                          onClick={async () =>
                            (await confirm({
                              title: t('classes.deleteActivity', { name: g.name }),
                              text: g.memberCount ? t('classes.deleteActivityText', { count: g.memberCount }) : null,
                              danger: true,
                              confirmLabel: t('common.delete'),
                            })) && run(() => remove.mutateAsync(g.id), t('common.saved'))
                          }
                        >
                          <I.delete />
                        </IconButton>
                      </Box>
                    )}
                  </Stack>
                );
              })}
            </Card>
          ) : (
            <EmptyState icon="classes" title={t('classes.noActivities')} />
          )
        }
      </Query>
      {members && <MembersDialog group={members} onClose={() => setMembers(null)} />}
      {editing && (
        <NameDialog
          title={t('classes.renameOf', { name: editing.name })}
          name={editing.name}
          onClose={() => setEditing(null)}
          onSave={(name) => rename.mutateAsync({ id: editing.id, name })}
        />
      )}
    </Stack>
  );
}
