import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Grid, Stack } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import SaveButton from '../../shared/components/SaveButton';
import { useSections } from '../../shared/components/SectionSelect';
import { applyServerErrors } from '../../shared/components/fields';
import { Block, BottomBar, Fact, Facts, Section } from '../../shared/components/pieces';
import useJustNow from '../../shared/hooks/useJustNow';
import { useNotify } from '../../shared/hooks/useNotify';
import { useUnsaved } from '../../shared/hooks/useUnsaved';
import { fmtDate, localName } from '../../shared/utils/format';
import { LANGUAGES } from '../../i18n';
import { can } from '../../shared/utils/permissions';
import { useAuth } from '../../app/AuthContext';
import AadhaarFact from './AadhaarFact';
import useStudentFields from './studentFields';
import { formErrors, schemaFor, toBody, toForm } from './studentSchema';
import useMyClasses from './useMyClasses';

// Side by side on a computer, one below the other on a phone.
const Columns = styled('div')(({ theme: th }) => ({
  display: 'grid',
  gap: th.spacing(3),
  alignItems: 'start',
  gridTemplateColumns: 'minmax(0, 1fr)',
  [th.breakpoints.up('lg')]: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
}));
// A number to call, big enough for a thumb.
const TapLink = styled('a')({ display: 'inline-block', padding: '10px 0', margin: '-10px 0', minWidth: 44 });

const Group = ({ title, children }) => (
  <Section title={title}>
    <Block>
      <Grid container spacing={2}>
        {children}
      </Grid>
    </Block>
  </Section>
);

// Everything that is known about a child, in boxes that can be changed on the spot. Save comes up as soon as something is different.
function Editable({ s, own, onSave }) {
  const { t, i18n } = useTranslation();
  const notify = useNotify();
  const { sections } = useSections();
  const { mine } = useMyClasses();
  const { access } = useAuth();
  const [just, sayJust] = useJustNow();
  const [seen, setSeen] = useState(s);
  const [saved, setSaved] = useState(s); // what the boxes started with
  const hasClass = Boolean(s.enrollment);
  const { control, handleSubmit, reset, setError, formState } = useForm({
    resolver: zodResolver(schemaFor(hasClass, saved)),
    defaultValues: toForm(s),
  });
  const { isDirty, isSubmitting } = formState;
  // Changed somewhere else, and nothing is typed here: follow it.
  if (s !== seen) {
    setSeen(s);
    if (!isDirty && !isSubmitting) setSaved(s);
  }
  useEffect(() => reset(toForm(saved)), [saved, reset]);
  useUnsaved(isDirty);
  const save = async (values) => {
    try {
      setSaved(await onSave(toBody(values, saved)));
      sayJust(t('common.saved'));
    } catch (err) {
      applyServerErrors(formErrors(err), setError, t);
      notify.error(err);
    }
  };
  // Their own class is in the list even when the list is still on its way.
  const theirs = s.enrollment && { id: s.enrollment.classSectionId, name: s.enrollment.sectionName };
  const classes = sections.filter((x) => mine(x.id));
  const f = useStudentFields({
    control,
    student: saved,
    classes: theirs && !classes.some((x) => x.id === theirs.id) ? [theirs, ...classes] : classes,
    fixedGr: !can(access, 'students.gr'),
  });
  return (
    <Box component="form" noValidate onSubmit={handleSubmit(save)} aria-label={t('students.edit')}>
      <Columns>
        <Group title={t('students.sections.child')}>
          {f.name}
          {f.gender}
          {f.otherNames}
          {f.dob}
          {f.bloodGroup}
          {f.dobUnknown}
          {f.aadhaar}
          {saved.hasAadhaar && (
            <Grid size={{ xs: 12, sm: 6 }} sx={{ alignSelf: 'center' }}>
              <AadhaarFact key={saved.aadhaarLast4} s={saved} own={own} bare />
            </Grid>
          )}
        </Group>
        <Stack sx={{ gap: 3 }}>
          <Group title={t('students.sections.family')}>
            {f.guardianName}
            {f.guardianRelation}
            {f.guardianPhone}
            {f.guardianPhone2}
            {f.fatherName}
            {f.motherName}
            {f.address}
          </Group>
          <Group title={t('students.sections.school')}>
            {hasClass && f.classSectionId}
            {hasClass && f.rollNumber}
            {f.grNumber}
            {f.admissionDate}
            {f.consentPhoto}
            {s.activities?.length > 0 && (
              <Grid size={12}>
                {t('classes.tabs.activities')}: {s.activities.map((a) => localName(a, i18n.language)).join(', ')}
              </Grid>
            )}
          </Group>
        </Stack>
      </Columns>
      {(isDirty || isSubmitting || just) && (
        <BottomBar sx={{ mt: 2 }}>
          <SaveButton type="submit" saving={isSubmitting} saved={!isDirty && just} sx={{ width: { sm: 280 } }}>
            {t('students.save')}
          </SaveButton>
        </BottomBar>
      )}
    </Box>
  );
}

// The same for somebody who may only look. An empty line says that nothing is known, not that it is hidden.
function ReadOnly({ s, own }) {
  const { t, i18n } = useTranslation();
  const line = (k, value, label = t(`students.fields.${k}`)) => (
    <Fact key={k} label={label}>
      {value || '–'}
    </Fact>
  );
  const age =
    s.age !== null && s.age !== undefined ? `${t('students.ageYears', { count: s.age })}${s.dobIsApproximate ? ` (${t('students.approx')})` : ''}` : null;
  const phone = (n) => n && <TapLink href={`tel:${n}`}>{n}</TapLink>;
  const names = LANGUAGES.filter((l) => s.nameTranslations?.[l.code]).map((l) => `${s.nameTranslations[l.code]} (${l.native})`);
  return (
    <Columns>
      <Section title={t('students.sections.child')}>
        <Facts>
          {line('name', s.name)}
          {names.length > 0 && line('otherNames', names.join(', '), t('roles.otherLanguages'))}
          {line('gender', s.gender && t(`students.gender.${s.gender}`))}
          {line('dob', [fmtDate(s.dob), age].filter(Boolean).join(', '))}
          {line('bloodGroup', s.bloodGroup)}
          {line('aadhaar', s.aadhaarLast4 && <AadhaarFact key={s.aadhaarLast4} s={s} own={own} />)}
        </Facts>
      </Section>
      <Stack sx={{ gap: 3 }}>
        <Section title={t('students.sections.family')}>
          <Facts>
            {line('guardianName', s.guardianName)}
            {line('guardianRelation', s.guardianRelation && t(`students.relations.${s.guardianRelation}`))}
            {line('guardianPhone', phone(s.guardianPhone))}
            {line('guardianPhone2', phone(s.guardianPhone2))}
            {line('fatherName', s.fatherName)}
            {line('motherName', s.motherName)}
            {line('address', s.address)}
          </Facts>
        </Section>
        <Section title={t('students.sections.school')}>
          <Facts>
            {line('class', s.enrollment?.sectionName)}
            {line('rollNumber', s.enrollment?.rollNumber)}
            {line('grNumber', s.grNumber)}
            {line('admissionDate', fmtDate(s.admissionDate))}
            {line('consentPhoto', s.consentPhoto ? t('common.yes') : t('common.no'))}
            {line('activities', s.activities?.map((a) => localName(a, i18n.language)).join(', '), t('classes.tabs.activities'))}
          </Facts>
        </Section>
      </Stack>
    </Columns>
  );
}

export default function StudentDetails({ s, own, canWrite, onSave, children }) {
  return (
    <Stack sx={{ gap: 3 }}>
      {canWrite ? <Editable key={s.id} s={s} own={own} onSave={onSave} /> : <ReadOnly s={s} own={own} />}
      {children}
    </Stack>
  );
}
