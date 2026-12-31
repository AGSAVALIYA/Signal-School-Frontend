import { Link as RouterLink } from 'react-router';
import { Button, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useGet } from '../../api/hooks';
import { Row, Rows, Section } from '../../shared/components/pieces';
import { PageHeader, Query } from '../../shared/components/ui';
import { roleName } from '../../shared/utils/permissions';
import { I } from '../../theme/icons';
import { same } from './roles';

// The roles of the trust: the usual ones, whose rights can be changed, and its own.
export default function RolesPage() {
  const { t } = useTranslation();
  const q = useGet('/roles');
  const detail = (r) =>
    [
      t(`roles.scope.${r.scope}`),
      r.scope !== 'trust' && (r.permissions.length ? t('roles.rights', { count: r.permissions.length }) : t('roles.noRights')),
      r.standard && !same(r.standard, r.permissions) && t('roles.changed'),
    ]
      .filter(Boolean)
      .join(', ');
  const people = (r) => t('roles.people', { count: r.people });
  return (
    <>
      <PageHeader
        back="/staff"
        title={t('roles.title')}
        help={t('help.roles')}
        actions={
          <Button variant="contained" startIcon={<I.add />} component={RouterLink} to="/staff/roles/new">
            {t('roles.add')}
          </Button>
        }
      />
      <Query q={q}>
        {({ data }) => {
          const own = data.roles.filter((r) => r.id);
          const usual = data.roles.filter((r) => r.standard);
          return (
            <>
              <Section title={t('roles.own')} sx={{ mb: 3 }}>
                {own.length ? (
                  <Rows>
                    {own.map((r) => (
                      <Row
                        key={r.id}
                        to={`/staff/roles/${r.id}`}
                        icon="staff"
                        title={roleName(t, { roleName: r.name, roleNames: r.nameTranslations })}
                        detail={detail(r)}
                        end={people(r)}
                      />
                    ))}
                  </Rows>
                ) : (
                  <Typography sx={{ color: 'text.secondary' }}>{t('roles.ownNone')}</Typography>
                )}
              </Section>
              <Section title={t('roles.usual')} note={t('roles.ownerAll')}>
                <Rows>
                  {usual.map((r) => (
                    <Row key={r.role} to={`/staff/roles/${r.role}`} icon="staff" title={roleName(t, r)} detail={detail(r)} end={people(r)} />
                  ))}
                </Rows>
              </Section>
            </>
          );
        }}
      </Query>
    </>
  );
}
