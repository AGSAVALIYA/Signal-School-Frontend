import { useEffect, useRef } from 'react';
import { Grid, IconButton, InputAdornment } from '@mui/material';
import { useController, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import OtherLanguages from '../../shared/components/OtherLanguages';
import { CheckField, Field } from '../../shared/components/fields';
import { todayISO } from '../../shared/utils/format';
import { I } from '../../theme/icons';
import { RELATIONS } from './studentSchema';

const suggest = (name, language) => import('../../shared/utils/transliterate').then((x) => x.writtenIn(name, language));

// The name in the other languages. When the name is corrected, what was only a suggestion for the old one follows it; what somebody
// wrote stays.
function Names({ control }) {
  const { i18n } = useTranslation();
  const name = useWatch({ control, name: 'name' });
  const { field } = useController({ control, name: 'nameTranslations' });
  const now = useRef(field);
  useEffect(() => {
    now.current = field;
  });
  const told = useRef(name);
  useEffect(() => {
    const before = told.current;
    if (name === before) return undefined;
    const timer = setTimeout(async () => {
      told.current = name;
      const [old, next] = await Promise.all([suggest(before, i18n.language), suggest(name.trim(), i18n.language)]);
      const { value, onChange } = now.current;
      const follow = Object.keys(next).filter((l) => value[l] && value[l] === old[l]);
      if (follow.length) onChange({ ...value, ...Object.fromEntries(follow.map((l) => [l, next[l]])) });
    }, 600);
    return () => clearTimeout(timer);
  }, [name, i18n.language]);
  return <OtherLanguages name={name ?? ''} names={field.value} max={150} suggest={suggest} onChange={(change) => field.onChange(change(now.current.value))} />;
}

// A number to call beside the box that holds it.
function PhoneField({ control, name, label, call }) {
  const { t } = useTranslation();
  const number = useWatch({ control, name });
  const button = call && number && (
    <InputAdornment position="end">
      <IconButton component="a" href={`tel:${number}`} aria-label={t('students.call', { number })} edge="end" color="primary">
        <I.phone />
      </IconButton>
    </InputAdornment>
  );
  return (
    <Field
      control={control}
      name={name}
      label={label}
      type="tel"
      slotProps={{ htmlInput: { inputMode: 'tel' }, input: { endAdornment: button || undefined } }}
    />
  );
}

// Every field of a child, by name, for the form that adds one and for the page where they are changed. `student`: the saved child;
// `fixedGr`: this person may not change its register number.
export default function useStudentFields({ control, student, classes, noClasses, fixedGr }) {
  const { t } = useTranslation();
  const dobUnknown = useWatch({ control, name: 'dobUnknown' });
  const put = (name, element, half = true) => (
    <Grid key={name} size={{ xs: 12, sm: half ? 6 : 12 }}>
      {element}
    </Grid>
  );
  const f = (name, { half, ...props } = {}) => put(name, <Field control={control} name={name} label={t(`students.fields.${name}`)} {...props} />, half);
  const phone = (name) => put(name, <PhoneField control={control} name={name} label={t(`students.fields.${name}`)} call={Boolean(student)} />);
  const tick = (name) => put(name, <CheckField control={control} name={name} label={t(`students.fields.${name}`)} />, false);
  return {
    name: f('name', { required: true, autoFocus: !student }),
    otherNames: put('otherNames', <Names control={control} />, false),
    classSectionId: f('classSectionId', {
      label: t('students.fields.class'),
      required: true,
      select: true,
      options: classes.map((s) => ({ value: s.id, label: s.name })),
      helperText: noClasses ? t('classes.noSections') : undefined,
      type: 'number',
    }),
    gender: f('gender', { select: true, options: ['F', 'M', 'O'].map((v) => ({ value: v, label: t(`students.gender.${v}`) })) }),
    dob: dobUnknown ? f('approxAge', { type: 'number' }) : f('dob', { type: 'date', slotProps: { htmlInput: { max: todayISO() } } }),
    dobUnknown: tick('dobUnknown'),
    guardianName: f('guardianName'),
    guardianRelation: f('guardianRelation', { select: true, options: RELATIONS.map((v) => ({ value: v, label: t(`students.relations.${v}`) })) }),
    guardianPhone: phone('guardianPhone'),
    guardianPhone2: phone('guardianPhone2'),
    fatherName: f('fatherName'),
    motherName: f('motherName'),
    rollNumber: f('rollNumber', { type: 'number', helperText: student ? undefined : t('students.rollAuto') }),
    address: f('address', { half: false, multiline: true, minRows: 2 }),
    grNumber: f('grNumber', {
      disabled: fixedGr,
      required: Boolean(student),
      helperText: fixedGr ? t('students.grFixed') : student ? undefined : t('students.grAuto'),
    }),
    admissionDate: f('admissionDate', { type: 'date' }),
    bloodGroup: f('bloodGroup'),
    aadhaar: f('aadhaar', {
      helperText: student?.aadhaarLast4 ? t('students.aadhaarChange') : undefined,
      onFocus: (e) => e.target.select(),
      slotProps: { htmlInput: { inputMode: 'numeric', maxLength: 14, autoComplete: 'off' } },
    }),
    consentPhoto: tick('consentPhoto'),
  };
}
