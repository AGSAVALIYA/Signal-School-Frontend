import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  AlertTitle,
  Button,
  Collapse,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  List,
  ListItemButton,
  ListItemText,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router';
import { api } from '../../api/client';
import { newKey } from '../../api/once';
import { session } from '../../api/session';
import { useTranslation } from 'react-i18next';
import AppDialog, { DialogCancel } from '../../shared/components/AppDialog';
import { CheckField, Field, applyServerErrors } from '../../shared/components/fields';
import { useSections } from '../../shared/components/SectionSelect';
import { useNotify } from '../../shared/hooks/useNotify';
import { todayISO } from '../../shared/utils/format';
import { I } from '../../theme/icons';
import { MORE_FIELDS, RELATIONS, formErrors, schemaFor, toBody, toForm } from './studentSchema';
import { AdmissionYear, useAdmissionYear } from '../years/AdmissionYear';
import useMyClasses from './useMyClasses';

// What was typed for a new child when somebody opened a child of the list "already here?" to look: it is there again at the
// next "Add student". In memory only: names are not written to a shared phone.
let aside = null;

// One form for teachers, clerks and admins: essentials first, everything else under "More details".
export default function StudentForm({ student, sectionId, onSubmit, onClose }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const { year, choice } = useAdmissionYear();
  const { sections, isSuccess } = useSections(student ? undefined : year);
  const { mine, ids } = useMyClasses();
  const classes = sections.filter((s) => mine(s.id));
  const hasClass = !student || Boolean(student.enrollment);
  const [more, setMore] = useState(Boolean(student));
  const { control, getValues, handleSubmit, setError, setValue, formState } = useForm({
    resolver: zodResolver(schemaFor(hasClass, student)),
    // The class that is open in the list, or the teacher's only class.
    defaultValues: toForm(student, sectionId && mine(sectionId) ? sectionId : ids.length === 1 ? ids[0] : null),
    shouldFocusError: false, // done below: the field may be inside the closed section
  });
  const dobUnknown = useWatch({ control, name: 'dobUnknown' });

  // Returning children (migrant families) should be re-admitted, not added twice: check before the first save, and
  // again when the name or phone was changed after the warning.
  const [matches, setMatches] = useState([]);
  const checked = useRef(null);
  const [owner] = useState(() => `${session.get().userId}.${session.get().schoolId}`);
  const [back] = useState(() => (!student && aside?.owner === owner ? aside : null));
  useEffect(() => {
    if (student) return;
    aside = null;
    if (!back) return;
    checked.current = back.checked;
    Object.entries(back.values).forEach(([k, v]) => setValue(k, v, { shouldDirty: true }));
  }, [back, student, setValue]);
  const warning = useRef(null);
  useEffect(() => {
    if (matches.length) warning.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [matches]);

  const form = useRef(null);
  const waiting = useRef(false); // the first error is shown when "More details" has finished opening
  const goToError = () => {
    waiting.current = false;
    const input = form.current?.querySelector('[aria-invalid="true"], .Mui-error [role="combobox"]');
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const showFirstError = (fields) => {
    if (!more && MORE_FIELDS.some((f) => f in fields)) {
      waiting.current = true;
      setMore(true);
    } else setTimeout(goToError, 50); // when the error texts are on the screen
  };

  const save = async (values) => {
    if (!student) {
      const who = JSON.stringify([values.name, values.guardianPhone]);
      if (checked.current !== who) {
        const found = await api
          .get('/students/possible-duplicates', { name: values.name, guardianPhone: values.guardianPhone || undefined })
          .then((r) => r.data)
          .catch(() => []);
        checked.current = who;
        setMatches(found);
        if (found.length) return;
      }
    }
    try {
      await onSubmit(toBody(values, student), key.current, year);
      onClose();
    } catch (e) {
      const err = formErrors(e);
      applyServerErrors(err, setError);
      notify.error(e);
      if (Object.keys(err.fields).length) showFirstError(err.fields);
    }
  };
  // One key for this opened form: sent again after a lost answer, the child is still added once.
  const key = useRef(newKey());
  // The keyboard's Enter key can send the form a second time while the first save is on its way.
  const saving = useRef(false);
  const submit = async (e) => {
    e.preventDefault();
    if (saving.current) return;
    saving.current = true;
    try {
      await handleSubmit(save, showFirstError)(e);
    } finally {
      saving.current = false;
    }
  };

  const g = (name, label, { half = true, ...props } = {}) => (
    <Grid size={{ xs: 12, sm: half ? 6 : 12 }}>
      <Field control={control} name={name} label={label} {...props} />
    </Grid>
  );
  const max = { slotProps: { htmlInput: { max: todayISO() } } };

  return (
    <AppDialog onClose={onClose} unsaved={formState.isDirty} maxWidth="md" fullScreen={phone} aria-labelledby="student-form-title">
      <DialogTitle id="student-form-title">{student ? t('students.edit') : t('students.add')}</DialogTitle>
      <DialogContent dividers>
        {matches.length > 0 && (
          <Alert severity="warning" sx={{ mb: 2 }} ref={warning}>
            <AlertTitle>{t('students.duplicates.title')}</AlertTitle>
            {t('students.duplicates.text')}
            <List component="div" dense disablePadding>
              {matches.map((d) => (
                <ListItemButton
                  key={d.id}
                  component={RouterLink}
                  to={`/students/${d.id}`}
                  onClick={() => (aside = { owner, values: getValues(), checked: checked.current })}
                  sx={{ borderRadius: '12px' }}
                >
                  <ListItemText
                    primary={`${d.name}, GR ${d.grNumber}`}
                    secondary={[d.lastClass, t(`students.statuses.${d.status}`), d.guardianName, d.samePhone && t('students.duplicates.samePhone')]
                      .filter(Boolean)
                      .join(', ')}
                  />
                  <I.chevron />
                </ListItemButton>
              ))}
            </List>
          </Alert>
        )}
        {back && !matches.length && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {t('students.typedBefore')}
          </Alert>
        )}
        <Grid container spacing={2} component="form" id="student-form" ref={form} onSubmit={submit} noValidate>
          {!student && choice && (
            <Grid size={{ xs: 12 }}>
              <AdmissionYear choice={choice} onChange={() => setValue('classSectionId', null)} />
            </Grid>
          )}
          {g('name', t('students.fields.name'), { required: true, autoFocus: !student })}
          {hasClass &&
            g('classSectionId', t('students.fields.class'), {
              required: true,
              select: true,
              options: classes.map((s) => ({ value: s.id, label: s.name })),
              helperText: isSuccess && !classes.length ? t('classes.noSections') : undefined,
              type: 'number',
            })}
          {g('gender', t('students.fields.gender'), { select: true, options: ['F', 'M', 'O'].map((v) => ({ value: v, label: t(`students.gender.${v}`) })) })}
          {dobUnknown ? g('approxAge', t('students.fields.approxAge'), { type: 'number' }) : g('dob', t('students.fields.dob'), { type: 'date', ...max })}
          <Grid size={{ xs: 12 }} sx={{ mt: -1 }}>
            <CheckField control={control} name="dobUnknown" label={t('students.fields.dobUnknown')} />
          </Grid>
          {g('guardianName', t('students.fields.guardianName'))}
          {g('guardianRelation', t('students.fields.guardianRelation'), {
            select: true,
            options: RELATIONS.map((v) => ({ value: v, label: t(`students.relations.${v}`) })),
          })}
          {g('guardianPhone', t('students.fields.guardianPhone'), { type: 'tel', slotProps: { htmlInput: { inputMode: 'tel' } } })}
          <Grid size={{ xs: 12 }}>
            <Button
              onClick={() => setMore((m) => !m)}
              aria-expanded={more}
              endIcon={<I.expand sx={{ transform: more ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />}
            >
              {t('students.moreDetails')}
            </Button>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Collapse in={more} onEntered={() => waiting.current && goToError()}>
              <Grid container spacing={2} sx={{ pt: 1 }}>
                {g('guardianPhone2', t('students.fields.guardianPhone2'), { type: 'tel', slotProps: { htmlInput: { inputMode: 'tel' } } })}
                {g('fatherName', t('students.fields.fatherName'))}
                {g('motherName', t('students.fields.motherName'))}
                {hasClass && g('rollNumber', t('students.fields.rollNumber'), { type: 'number', helperText: student ? undefined : t('students.rollAuto') })}
                {g('address', t('students.fields.address'), { half: false, multiline: true, minRows: 2 })}
                {g('grNumber', t('students.fields.grNumber'), { helperText: student ? undefined : t('students.grAuto') })}
                {g('admissionDate', t('students.fields.admissionDate'), { type: 'date' })}
                {g('bloodGroup', t('students.fields.bloodGroup'))}
                {g('aadhaar', t('students.fields.aadhaar'), {
                  helperText: student?.aadhaarLast4 ? t('students.aadhaarChange') : undefined,
                  onFocus: (e) => e.target.select(),
                  slotProps: { htmlInput: { inputMode: 'numeric', maxLength: 14, autoComplete: 'off' } },
                })}
                <Grid size={{ xs: 12 }}>
                  <CheckField control={control} name="consentPhoto" label={t('students.fields.consentPhoto')} />
                </Grid>
              </Grid>
            </Collapse>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ p: 2, gap: 1, flexWrap: 'wrap' }}>
        <DialogCancel />
        <Button type="submit" form="student-form" variant="contained" size="large" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? t('common.saving') : matches.length ? t('students.duplicates.addAnyway') : t('students.save')}
        </Button>
      </DialogActions>
    </AppDialog>
  );
}
