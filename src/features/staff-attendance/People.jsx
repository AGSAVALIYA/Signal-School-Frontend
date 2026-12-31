import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { Box, Button, MenuItem, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useGetPages, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { Face } from '../../shared/components/LongList';
import { Rows } from '../../shared/components/pieces';
import Segments from '../../shared/components/Segments';
import { EmptyState, ListSkeleton, Query, ShowMore } from '../../shared/components/ui';
import { useAction } from '../../shared/hooks/useNotify';
import { fmtDateTime } from '../../shared/utils/format';
import { can } from '../../shared/utils/permissions';
import { I } from '../../theme/icons';

const NOBODY = 'nobody';
const NOT_STAFF = 'ignored';
const SHOW = ['open', 'linked', 'ignored'];

// Everybody the machine knows, and who of the staff that is. A choice is saved at once.
export default function People({ several }) {
  const { t } = useTranslation();
  const { access } = useAuth();
  const run = useAction();
  const [show, setShow] = useState('open');
  const staff = useGet('/users', { status: 'active' });
  const q = useGetPages('/staff-attendance/people', { show }, { pageSize: 100 });
  const link = useSend((links) => api.put('/staff-attendance/people', { links }), { invalidate: ['/staff-attendance'] });
  const nameOf = (p) => p.name || t('staffAttendance.number', { number: p.number });
  const save = (links, said) => run(() => link.mutateAsync(links), said);
  const choose = (p, value) => {
    const userId = [NOBODY, NOT_STAFF].includes(value) ? null : Number(value);
    const name = userId && staff.data.data.find((u) => u.id === userId)?.name;
    save(
      [{ id: p.id, userId, ignored: value === NOT_STAFF }],
      name ? t('staffAttendance.linkedWith', { name: nameOf(p), teacher: name }) : t('staffAttendance.linkSaved'),
    );
  };
  return (
    <>
      <Typography sx={{ mb: 2, color: 'text.secondary', maxWidth: 720 }}>
        {t('staffAttendance.linkText')}{' '}
        {can(access, 'users.manage') && (
          <Box component={RouterLink} to="/staff?new=1" sx={{ color: 'primary.main', fontWeight: 600 }}>
            {t('staff.add')}
          </Box>
        )}
      </Typography>
      <Segments
        kind="choice"
        aria-label={t('staffAttendance.tabs.people')}
        value={show}
        onChange={setShow}
        items={SHOW.map((value) => ({ value, label: t(`staffAttendance.show.${value}`) }))}
        sx={{ mb: 2 }}
      />
      <Query q={q} loading={<ListSkeleton />}>
        {({ data }) => {
          const sure = data.filter((p) => p.suggestion);
          if (!data.length)
            return (
              <EmptyState
                icon={show === 'open' ? 'done' : 'staff'}
                title={t(`staffAttendance.none.${show}`)}
                text={show === 'open' ? t('staffAttendance.none.openText') : undefined}
              />
            );
          return (
            <>
              {sure.length > 1 && (
                <Button
                  variant="contained"
                  startIcon={<I.done />}
                  disabled={link.isPending}
                  onClick={() => save(sure.map((p) => ({ id: p.id, userId: p.suggestion.id })), t('staffAttendance.linkSaved'))} // prettier-ignore
                  sx={{ mb: 2 }}
                >
                  {t('staffAttendance.linkAll', { count: sure.length })}
                </Button>
              )}
              <Rows sx={{ '& .row': { flexWrap: 'wrap', rowGap: 1.25, py: 1.5 }, '& .main': { flex: '1 1 200px' } }}>
                {data.map((p) => (
                  <div className="row" key={p.id}>
                    <Face name={p.name || p.number} />
                    <span className="main">
                      <b>{nameOf(p)}</b>
                      <small>
                        {[
                          p.name && t('staffAttendance.number', { number: p.number }),
                          several && p.machine,
                          p.lastPunchAt ? t('staffAttendance.lastPunchAt', { time: fmtDateTime(p.lastPunchAt) }) : t('staffAttendance.noPunch'),
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </small>
                    </span>
                    {p.suggestion && (
                      <Button
                        variant="tonal"
                        disabled={link.isPending}
                        onClick={() => choose(p, String(p.suggestion.id))}
                        aria-label={t('staffAttendance.linkAs', { name: nameOf(p), teacher: p.suggestion.name })}
                        sx={{ flex: { xs: '1 1 100%', sm: '0 1 auto' } }}
                      >
                        {t('staffAttendance.isThis', { name: p.suggestion.name })}
                      </Button>
                    )}
                    <TextField
                      select
                      className="pill"
                      value={p.ignored ? NOT_STAFF : p.userId && staff.data ? String(p.userId) : NOBODY}
                      onChange={(e) => choose(p, e.target.value)}
                      disabled={link.isPending || !staff.data}
                      slotProps={{ select: { SelectDisplayProps: { 'aria-label': t('staffAttendance.whoIs', { name: nameOf(p) }) } } }}
                      sx={{ flex: { xs: '1 1 100%', sm: '0 0 270px' } }}
                    >
                      <MenuItem value={NOBODY}>{t('staffAttendance.choose')}</MenuItem>
                      {/* Somebody who no longer works here keeps the link. */}
                      {p.userId && staff.data && !staff.data.data.some((u) => u.id === p.userId) && <MenuItem value={String(p.userId)}>{p.userName}</MenuItem>}
                      {(staff.data?.data ?? []).map((u) => (
                        <MenuItem key={u.id} value={String(u.id)}>
                          {u.name}
                        </MenuItem>
                      ))}
                      <MenuItem value={NOT_STAFF} sx={{ borderTop: 1, borderColor: 'divider' }}>
                        {t('staffAttendance.notStaff')}
                      </MenuItem>
                    </TextField>
                  </div>
                ))}
              </Rows>
              <ShowMore q={q} />
            </>
          );
        }}
      </Query>
    </>
  );
}
