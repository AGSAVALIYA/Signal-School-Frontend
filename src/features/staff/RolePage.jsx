import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Alert, Box, Button, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useGet, useSend } from '../../api/hooks';
import { keyring, withKey } from '../../api/once';
import SaveButton from '../../shared/components/SaveButton';
import Segments from '../../shared/components/Segments';
import { Block, Blocks, BottomBar, Section } from '../../shared/components/pieces';
import { NotFound, PageHeader, Query } from '../../shared/components/ui';
import { useConfirm } from '../../shared/hooks/useConfirm';
import useDraft from '../../shared/hooks/useDraft';
import { useAction, useNotify } from '../../shared/hooks/useNotify';
import { discardUnsaved, useUnsaved } from '../../shared/hooks/useUnsaved';
import { roleName } from '../../shared/utils/permissions';
import OtherLanguages from '../../shared/components/OtherLanguages';
import { namesToSend } from '../../shared/utils/otherNames';
import { GROUPS, same, toggle, wordOf } from './roles';

const nameOf = (r) => ({ role: r.role, roleName: r.name, roleNames: r.nameTranslations });
const NEW = { id: null, name: '', nameTranslations: {}, scope: 'classes', permissions: ['reports.view'], people: 0 };

// One role: its name, whether it is about the own classes or the whole school, and a tick for everything it may do.
function RoleForm({ role, offered }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const run = useAction();
  const notify = useNotify();
  const own = !role.standard; // of the trust: has a name, can go
  const [draft, setDraft, { touched }] = useDraft(role);
  const [wrong, setWrong] = useState(null);
  const [once] = useState(keyring); // sent again after a lost answer, the role is still made once
  const inv = { invalidate: ['/roles', '/users', '/audit'] };
  const permissions = draft.permissions.filter((p) => offered[draft.scope].includes(p));
  // Only the boxes that are on the screen: a name typed anew in Marathi has no other Marathi name.
  const names = namesToSend(draft.name, draft.nameTranslations, i18n.language);
  const everything = draft.scope === 'trust';
  const save = useSend(
    (body) =>
      role.id ? api.patch(`/roles/${role.id}`, body) : own ? api.post('/roles', body, withKey(once.keyFor(body))) : api.put(`/roles/${role.role}`, body),
    inv,
  );
  const remove = useSend(() => api.delete(`/roles/${role.id}`), inv);
  useUnsaved(touched);
  const leave = () => {
    discardUnsaved();
    navigate('/staff/roles', { replace: true });
  };
  const submit = async (e) => {
    e.preventDefault();
    if (own && !draft.name.trim()) return setWrong('REQUIRED');
    try {
      await save.mutateAsync({ ...(own && { name: draft.name.trim(), nameTranslations: names, scope: draft.scope }), permissions });
      notify.success(t('common.saved'));
      return leave();
    } catch (err) {
      if (err.code === 'IN_USE') return notify.error(t('roles.inUse', { count: role.people }));
      return err.fields?.name ? setWrong(err.fields.name) : notify.error(err);
    }
  };
  return (
    <Box component="form" onSubmit={submit} noValidate sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 3, maxWidth: 760 }}>
      {own ? (
        <Stack sx={{ gap: 2.5 }}>
          <TextField
            label={t('roles.name')}
            placeholder={t('roles.nameExample')}
            value={draft.name}
            autoFocus={!role.id}
            error={Boolean(wrong)}
            helperText={wrong ? t(`fieldErrors.${wrong}`) : undefined}
            onChange={(e) => {
              setWrong(null);
              setDraft((d) => ({ ...d, name: e.target.value }));
            }}
            slotProps={{ htmlInput: { maxLength: 60 } }}
          />
          <OtherLanguages
            name={draft.name}
            names={draft.nameTranslations ?? {}}
            suggest={(name, language) => api.post('/roles/translate', { name, language }).then((x) => x.data)}
            onChange={(next) => setDraft((d) => ({ ...d, nameTranslations: next(d.nameTranslations ?? {}) }))}
          />
          <Section title={t('roles.where')} note={t(`roles.scopeText.${draft.scope}`)}>
            <Segments
              kind="choice"
              aria-label={t('roles.where')}
              value={draft.scope}
              onChange={(scope) => setDraft((d) => ({ ...d, scope }))}
              items={['classes', 'school', 'trust'].map((k) => ({ value: k, label: t(`roles.scope.${k}`) }))}
            />
          </Section>
        </Stack>
      ) : (
        <Typography>{t(`roles.scopeText.${role.scope}`)}</Typography>
      )}
      {role.people > 0 && <Alert severity="info">{t('roles.concerns', { count: role.people })}</Alert>}
      {(everything ? [] : Object.entries(GROUPS)).map(([group, all]) => {
        const here = all.filter((p) => offered[draft.scope].includes(p));
        return (
          here.length > 0 && (
            <Section key={group} title={t(`roles.groups.${group}`)}>
              <Blocks>
                {here.map((perm) => (
                  <Block key={perm} sx={{ py: 0.25 }}>
                    <FormControlLabel
                      sx={{ width: '100%', minHeight: 48, mr: 0 }}
                      control={
                        <Checkbox checked={permissions.includes(perm)} onChange={() => setDraft((d) => ({ ...d, permissions: toggle(permissions, perm) }))} />
                      }
                      label={t(wordOf(perm))}
                    />
                  </Block>
                ))}
              </Blocks>
            </Section>
          )
        );
      })}
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        {role.standard && !same(role.standard, permissions) && (
          <Button variant="tonal" onClick={() => setDraft((d) => ({ ...d, permissions: role.standard }))}>
            {t('roles.reset')}
          </Button>
        )}
        {role.id && (
          <Button
            color="error"
            disabled={remove.isPending}
            onClick={async () => {
              if (role.people) return notify.error(t('roles.inUse', { count: role.people }));
              if (!(await confirm({ title: t('roles.deleteConfirm', { name: roleName(t, nameOf(role)) }), danger: true, confirmLabel: t('common.delete') })))
                return undefined;
              return (await run(() => remove.mutateAsync().then(() => true))) && leave();
            }}
          >
            {t('common.delete')}
          </Button>
        )}
      </Stack>
      <BottomBar>
        <SaveButton
          type="submit"
          saving={save.isPending}
          disabled={save.isPending || (!touched && Boolean(role.id || role.standard))}
          sx={{ width: { sm: 260 } }}
        >
          {t('common.save')}
        </SaveButton>
      </BottomBar>
    </Box>
  );
}

export default function RolePage() {
  const { t } = useTranslation();
  const { key } = useParams();
  const q = useGet('/roles');
  return (
    <Query q={q}>
      {({ data }) => {
        const role = key === 'new' ? NEW : data.roles.find((r) => (r.id ? String(r.id) === key : r.standard && r.role === key));
        if (!role) return <NotFound />;
        return (
          <>
            <PageHeader back="/staff/roles" title={key === 'new' ? t('roles.add') : roleName(t, nameOf(role))} />
            <RoleForm key={key} role={role} offered={data.offered} />
          </>
        );
      }}
    </Query>
  );
}
