import { useState } from 'react';
import { Box, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { EmptyState, Query } from '../../shared/components/ui';
import { useAction } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useIcons } from '../../theme/LookContext';
import AddInline from './AddInline';
import NameDialog from './NameDialog';
import { INV } from './shared';

// The levels of the school (Balwadi, Std 1, …), the same every year, and which one follows which.
export default function GradesTab() {
  const { t } = useTranslation();
  const I = useIcons();
  const run = useAction();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null);
  const q = useGet('/grades');
  const add = useSend((name) => api.post('/grades', { name }), { invalidate: INV });
  const patch = useSend(({ id, ...body }) => api.patch(`/grades/${id}`, body), { invalidate: INV });
  const order = useSend((list) => api.put('/grades/order', list), { invalidate: INV });
  const remove = useSend((id) => api.delete(`/grades/${id}`), { invalidate: INV });
  const busy = patch.isPending || order.isPending || remove.isPending;
  return (
    <Query q={q}>
      {({ data }) => {
        const move = (i, d) => {
          const j = i + d;
          run(() => order.mutateAsync(data.map((g, k) => ({ id: g.id, sortOrder: k === i ? j : k === j ? i : k }))));
        };
        return (
          <Stack sx={{ gap: 2.5, maxWidth: 960 }}>
            <Typography sx={{ color: 'text.secondary' }}>{t('classes.gradesHelp')}</Typography>
            {data.length ? (
              <div>
                {data.map((g, i) => {
                  const open = !g.isFinal && !g.nextGradeId;
                  return (
                    <Box
                      key={g.id}
                      sx={{
                        display: 'grid',
                        gap: 1,
                        alignItems: 'center',
                        gridTemplateColumns: { xs: '1fr', sm: '1fr 280px' },
                        py: 1.5,
                        borderTop: 1,
                        borderColor: 'divider',
                      }}
                    >
                      <Stack direction="row" sx={{ alignItems: 'center' }}>
                        <Typography sx={{ flex: 1, minWidth: 0, fontWeight: 600, overflowWrap: 'anywhere' }}>{g.name}</Typography>
                        <IconButton aria-label={`${t('common.moveUp')}: ${g.name}`} disabled={!i || busy} onClick={() => move(i, -1)}>
                          <I.up />
                        </IconButton>
                        <IconButton aria-label={`${t('common.moveDown')}: ${g.name}`} disabled={i === data.length - 1 || busy} onClick={() => move(i, 1)}>
                          <I.down />
                        </IconButton>
                        <IconButton aria-label={t('classes.renameOf', { name: g.name })} onClick={() => setEditing(g)}>
                          <I.edit />
                        </IconButton>
                        <IconButton
                          aria-label={`${t('common.delete')}: ${g.name}`}
                          disabled={busy}
                          onClick={async () =>
                            (await confirm({
                              title: t('classes.deleteGrade', { name: g.name }),
                              text: t('classes.deleteGradeText'),
                              danger: true,
                              confirmLabel: t('common.delete'),
                            })) && run(() => remove.mutateAsync(g.id), t('common.saved'))
                          }
                        >
                          <I.delete />
                        </IconButton>
                      </Stack>
                      <TextField
                        select
                        size="small"
                        label={t('classes.nextGrade')}
                        value={g.isFinal ? 'last' : (g.nextGradeId ?? '')}
                        disabled={busy}
                        error={open}
                        helperText={open ? t('classes.needsNext') : undefined}
                        onChange={({ target: { value } }) =>
                          run(
                            () => patch.mutateAsync({ id: g.id, isFinal: value === 'last', nextGradeId: value === 'last' ? null : value || null }),
                            t('common.saved'),
                          )
                        }
                      >
                        <MenuItem value="">–</MenuItem>
                        {data
                          .filter((x) => x.id !== g.id)
                          .map((x) => (
                            <MenuItem key={x.id} value={x.id}>
                              {x.name}
                            </MenuItem>
                          ))}
                        <MenuItem value="last">{t('classes.finalGrade')}</MenuItem>
                      </TextField>
                    </Box>
                  );
                })}
              </div>
            ) : (
              <EmptyState icon="classes" title={t('classes.noGrades')} text={t('classes.noGradesText')} />
            )}
            <AddInline label={t('classes.gradeName')} onAdd={add.mutateAsync} />
            {editing && (
              <NameDialog
                title={t('classes.renameOf', { name: editing.name })}
                name={editing.name}
                onClose={() => setEditing(null)}
                onSave={(name) => patch.mutateAsync({ id: editing.id, name })}
              />
            )}
          </Stack>
        );
      }}
    </Query>
  );
}
