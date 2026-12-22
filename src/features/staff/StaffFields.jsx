import { useTranslation } from 'react-i18next';
import { Field } from '../../shared/components/fields';
import { useAuth } from '../../app/AuthContext';

const ROLES = ['teacher', 'clerk', 'admin', 'owner'];

// What PATCH/POST /users understands: an empty contact is null, not "".
export const contactBody = ({ name, phone, email }) => ({ name: name.trim(), phone: phone?.trim() || null, email: email?.trim() || null });

// Server errors of the staff forms, shown at the box to correct.
export function showStaffErrors(err, setError) {
  const fields = err.fields ?? {};
  // The cursor goes to the first box to correct.
  Object.entries(fields).forEach(([field, code], i) => setError(field, { message: code }, { shouldFocus: !i }));
  return { duplicate: err.code === 'DUPLICATE', shown: Object.keys(fields).length > 0 };
}

// Name, contact and role: the same four boxes when adding a person and on their page.
export default function StaffFields({ control, disabled, self, autoFocus }) {
  const { t } = useTranslation();
  const { role: myRole } = useAuth();
  const roles = ROLES.filter((r) => r !== 'owner' || myRole === 'owner' || disabled);
  return (
    <>
      <Field control={control} name="name" label={t('common.name')} required disabled={disabled} autoFocus={autoFocus} />
      <Field
        control={control}
        name="phone"
        label={t('staff.phone')}
        type="tel"
        disabled={disabled}
        helperText={disabled ? undefined : t('staff.contactHelp')}
      />
      <Field control={control} name="email" label={t('staff.email')} type="email" disabled={disabled} />
      <Field
        control={control}
        name="role"
        label={t('staff.role')}
        select
        disabled={disabled || self}
        helperText={self ? t('staff.ownRole') : undefined}
        options={roles.map((r) => ({ value: r, label: t(`staff.roles.${r}`) }))}
      />
    </>
  );
}
