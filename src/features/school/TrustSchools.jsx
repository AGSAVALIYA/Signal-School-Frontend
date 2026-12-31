import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, Button, IconButton, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet, useSend } from '../../api/hooks';
import { api } from '../../api/client';
import { keyring, withKey } from '../../api/once';
import { useAuth } from '../../app/AuthContext';
import { ParentLogo } from '../../shared/components/Logo';
import { Query } from '../../shared/components/ui';
import { Fact, Facts, Section } from '../../shared/components/pieces';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { I } from '../../theme/icons';
import AddInline from '../classes/AddInline';
import NameDialog from '../classes/NameDialog';

const INV = ['/schools', '/organization', '/school'];
const percent = (n) => (n == null ? '–' : `${n}%`);

function SchoolLines({ s, here, onSwitch, onRestore, onArchive, busy }) {
  const { t } = useTranslation();
  const archived = s.status === 'archived';
  return (
    <Section
      level="h3"
      title={s.name}
      note={here ? t('school.current') : archived ? t('school.archived') : undefined}
      action={
        archived ? (
          <Button variant="tonal" disabled={busy} onClick={() => onRestore(s)}>
            {t('school.restore')}
          </Button>
        ) : (
          !here && (
            <Button variant="tonal" disabled={busy} onClick={() => onSwitch(s)}>
              {t('school.switch')}
            </Button>
          )
        )
      }
    >
      <Facts>
        <Fact label={t('nav.students')}>{s.students}</Fact>
        <Fact label={t('nav.staff')}>{s.teachers}</Fact>
        <Fact label={t('school.attendance30')}>{percent(s.attendance_rate_30d)}</Fact>
        <Fact label={t('school.syllabusPercent')}>{percent(s.syllabus_percent)}</Fact>
      </Facts>
      {here && onArchive && (
        <Button data-find="close-school" color="error" disabled={busy} onClick={() => onArchive(s)} sx={{ mt: 1, ml: -1 }}>
          {t('school.archive')}
        </Button>
      )}
    </Section>
  );
}

// Trust owner: every school at a glance, open another one, add, close or open a school again.
export default function TrustSchools() {
  const { t } = useTranslation();
  const run = useAction();
  const notify = useNotify();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { switchSchool, refreshMe, school } = useAuth();
  const org = useGet('/organization');
  const summary = useGet('/organization/summary');
  const [renaming, setRenaming] = useState(false);
  const [once] = useState(keyring); // sent again after a lost answer, the school is still added once
  const add = useSend((name) => api.post('/schools', { name }, withKey(once.keyFor(name))), { invalidate: INV });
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
    <Stack sx={{ gap: 3 }}>
      <Query q={org}>
        {({ data }) => (
          <>
            <ParentLogo sx={{ height: 104, alignSelf: 'flex-start' }} />
            <Section
              title={data.name}
              action={
                <IconButton data-find="trust-name" color="primary" aria-label={t('school.renameTrust')} onClick={() => setRenaming(true)}>
                  <I.edit />
                </IconButton>
              }
            />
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
            <Box sx={{ display: 'grid', columnGap: 6, rowGap: 4, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 380px), 1fr))' }}>
              {[...open, ...data.filter((s) => s.status !== 'active')].map((s) => (
                <SchoolLines
                  key={s.id}
                  s={s}
                  here={s.id === school?.id}
                  busy={restore.isPending || archive.isPending}
                  onSwitch={() => go(s.id, s.name)}
                  onRestore={onRestore}
                  onArchive={open.length > 1 ? onArchive : null}
                />
              ))}
            </Box>
          );
        }}
      </Query>
      <Section form title={t('school.addSchool')} sx={{ maxWidth: 640 }}>
        <div data-find="add-school">
          <AddInline
            label={t('school.newSchoolName')}
            helperText={t('school.addSchoolText')}
            onAdd={async (name) => {
              await add.mutateAsync(name);
              once.done();
              await refreshMe();
              notify.success(t('school.added', { name }));
            }}
          />
        </div>
      </Section>
    </Stack>
  );
}
