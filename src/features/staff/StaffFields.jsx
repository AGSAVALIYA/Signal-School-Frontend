import { useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Field } from '../../shared/components/fields';
import { useAuth } from '../../app/AuthContext';
import { useGet } from '../../api/hooks';
import { roleName } from '../../shared/utils/permissions';
import { keyOf } from './roles';

const ROLES = ['teacher', 'clerk', 'admin', 'support', 'owner'];
export const NO_PERSON = { name: '', phone: '', email: '', username: '', role: 'teacher' };

// Non-teaching staff stand in the list and never log in: they need no contact and have no password.
export const logsIn = ({ role }) => role !== 'support';

// What PATCH/POST /users understands: an empty contact is null, not "".
export const contactBody = ({ name, phone, email, username }) => ({
  name: name.trim(),
  phone: phone?.trim() || null,
  email: email?.trim() || null,
  username: username?.trim().toLowerCase() || null,
});

// The first box to correct before anything is sent: [field, code].
export function staffProblem(values) {
  const { name, phone, email, username } = contactBody(values);
  if (!name) return ['name', 'REQUIRED'];
  if (username && !(/^[a-z0-9._-]{3,40}$/.test(username) && /[a-z]/.test(username))) return ['username', 'USERNAME'];
  if (logsIn(values) && !phone && !email && !username) return ['phone', 'REQUIRED'];
  return null;
}

// Server errors of the staff forms, shown at the box to correct.
export function showStaffErrors(err, setError) {
  const fields = err.fields ?? {};
  // The cursor goes to the first box to correct.
  Object.entries(fields).forEach(([field, code], i) => setError(field, { message: code }, { shouldFocus: !i }));
  return { duplicate: err.code === 'DUPLICATE', shown: Object.keys(fields).length > 0 };
}

// Name, role (which decides what is needed below), contact and login name: the same boxes when adding a person and on their page.
// `person`: whom the form is about, when they are there already.
export default function StaffFields({ control, person, disabled, self, autoFocus }) {
  const { t } = useTranslation();
  const { role: myRole } = useAuth();
  const role = useWatch({ control, name: 'role' });
  const username = useWatch({ control, name: 'username' });
  const login = logsIn({ role });
  // Owners can change what their own role is called (Project Head), not what it is.
  const renames = self && myRole === 'owner';
  // The usual roles and those of the trust, as far as this person may give them.
  const { data } = useGet(disabled || (self && !renames) ? null : '/roles');
  const usual = ROLES.filter((r) => (data ? data.data.roles.find((x) => !x.id && x.role === r)?.mayGive : r !== 'owner' || myRole === 'owner'));
  const own = (data?.data.roles ?? []).filter((x) => x.id && x.mayGive && (!renames || x.role === 'owner'));
  const options = [
    ...usual.filter((r) => !renames || r === 'owner').map((r) => ({ value: r, label: t(`staff.roles.${r}`) })),
    ...own.map((x) => ({ value: `r${x.id}`, label: roleName(t, { roleName: x.name, roleNames: x.nameTranslations }) })),
  ];
  // The role somebody has stands there also while the list is on its way.
  if (person && !options.some((o) => o.value === keyOf(person))) options.push({ value: keyOf(person), label: roleName(t, person) });
  return (
    <>
      <Field control={control} name="name" label={t('common.name')} required disabled={disabled} autoFocus={autoFocus} />
      <Field
        control={control}
        name="role"
        label={t('staff.role')}
        select
        disabled={disabled || (self && !renames)}
        helperText={self && !renames ? t('staff.ownRole') : undefined}
        options={options}
      />
      <Field
        control={control}
        name="phone"
        label={t('staff.phone')}
        type="tel"
        disabled={disabled}
        helperText={disabled ? undefined : t(login ? 'staff.contactHelp' : 'staff.contactHelpSupport')}
      />
      <Field control={control} name="email" label={t('staff.email')} type="email" disabled={disabled} />
      {(login || username) && (
        <Field
          control={control}
          name="username"
          label={t('staff.username')}
          disabled={disabled}
          helperText={disabled ? undefined : t('staff.usernameHelp')}
          slotProps={{ htmlInput: { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, maxLength: 40 } }}
        />
      )}
    </>
  );
}
