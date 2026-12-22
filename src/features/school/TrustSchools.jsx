import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, Button, Card, CardContent, Chip, Grid, IconButton, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { Query, SectionTitle } from '../../shared/components/ui';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useIcons } from '../../theme/LookContext';
import AddInline from '../classes/AddInline';
import NameDialog from '../classes/NameDialog';

const INV = ['/schools', '/organization', '/school'];
const percent = (n) => (n == null ? '–' : `${n}%`);

function SchoolCard({ s, here, onSwitch, onRestore, onArchive, busy }) {
  const { t } = useTranslation();
  const archived = s.status === 'archived';
  const facts = [
    [t('dashboard.students'), s.students],
    [t('dashboard.teachers'), s.teachers],
    [t('school.attendance30'), percent(s.attendance_rate_30d)],
    [t('school.syllabusPercent'), percent(s.syllabus_percent)],
  ];
  return (
    <Card component="section" aria-label={s.name} sx={{ height: '100%', opacity: archived ? 0.85 : 1 }}>
      <CardContent sx={{ display: 'grid', gap: 1.5 }}>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
          <Typography variant="h3" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
            {s.name}
          </Typography>
          {here && <Chip size="small" color="primary" label={t('school.current')} />}
          {archived && <Chip size="small" label={t('school.archived')} />}
        </Stack>
        <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, m: 0 }}>
          {facts.map(([label, value]) => (
            <Box key={label}>
              <Typography component="dt" variant="body2" sx={{ color: 'text.secondary' }}>
                {label}
              </Typography>
              <Typography component="dd" sx={{ m: 0, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {value}
              </Typography>
            </Box>
          ))}
        </Box>
        {archived ? (
          <Button variant="outlined" disabled={busy} onClick={() => onRestore(s)} sx={{ justifySelf: 'start' }}>
            {t('school.restore')}
          </Button>
        ) : here ? (
          onArchive && (
            <Button color="error" disabled={busy} onClick={() => onArchive(s)} sx={{ justifySelf: 'start' }}>
              {t('school.archive')}
            </Button>
          )
        ) : (
          <Button variant="outlined" disabled={busy} onClick={() => onSwitch(s)} sx={{ justifySelf: 'start' }}>
            {t('school.switch')}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

// Trust owner: every school at a glance, open another one, add, close or open a school again.
export default function TrustSchools() {
  const { t } = useTranslation();
  const I = useIcons();
  const run = useAction();
  const notify = useNotify();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { switchSchool, refreshMe, school } = useAuth();
  const org = useGet('/organization');
  const summary = useGet('/organization/summary');
  const [renaming, setRenaming] = useState(false);
  const add = useSend((name) => api.post('/schools', { name }), { invalidate: INV });
  const restore = useSend((id) => api.post(`/schools/${id}/restore`), { invalidate: INV });
  const archive = useSend(() => api.patch('/school', { status: 'archived' }));
  const rename = useSend((name) => api.patch('/organization', { name }), { invalidate: ['/organization'] });

  const go = (id, name) => {
    switchSchool(id);
    navigate('/dashboard');
    notify.success(t('school.switched', { name }));
  };
  const onArchive = async (s) => {
    const ok = await confirm({
      title: t('school.archiveConfirm', { name: s.name }),
      text: t('school.archiveText'),
      danger: true,
      confirmLabel: t('school.archive'),
    });
    if (!ok || !(await run(() => archive.mutateAsync()))) return;
    // Nobody can work in a closed school: go on in the next open one.
    const other = summary.data.data.find((x) => x.id !== s.id && x.status === 'active');
    await refreshMe();
    go(other.id, other.name);
  };
  const onRestore = async (s) => {
    if (await run(() => restore.mutateAsync(s.id), t('school.restored', { name: s.name }))) refreshMe();
  };
  return (
    <Stack sx={{ gap: 2 }}>
      <Query q={org}>
        {({ data }) => (
          <>
            <SectionTitle
              icon="school"
              action={
                <IconButton aria-label={t('school.renameTrust')} onClick={() => setRenaming(true)}>
                  <I.edit />
                </IconButton>
              }
            >
              {data.name}
            </SectionTitle>
            {renaming && (
              <NameDialog title={t('school.renameTrust')} name={data.name} onClose={() => setRenaming(false)} onSave={(name) => rename.mutateAsync(name)} />
            )}
          </>
        )}
      </Query>
      <Query q={summary}>
        {({ data }) => {
          const open = data.filter((s) => s.status === 'active');
          return (
            <Grid container spacing={2}>
              {[...open, ...data.filter((s) => s.status !== 'active')].map((s) => (
                <Grid key={s.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <SchoolCard
                    s={s}
                    here={s.id === school?.id}
                    busy={restore.isPending || archive.isPending}
                    onSwitch={() => go(s.id, s.name)}
                    onRestore={onRestore}
                    onArchive={open.length > 1 ? onArchive : null}
                  />
                </Grid>
              ))}
            </Grid>
          );
        }}
      </Query>
      <Card sx={{ p: 2 }}>
        <SectionTitle>{t('school.addSchool')}</SectionTitle>
        <AddInline
          label={t('school.newSchoolName')}
          helperText={t('school.addSchoolText')}
          onAdd={async (name) => {
            await add.mutateAsync(name);
            await refreshMe();
            notify.success(t('common.saved'));
          }}
        />
      </Card>
    </Stack>
  );
}
