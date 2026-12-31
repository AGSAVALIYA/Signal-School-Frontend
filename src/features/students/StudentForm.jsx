import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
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
import { applyServerErrors } from '../../shared/components/fields';
import { useSections } from '../../shared/components/SectionSelect';
import { useNotify } from '../../shared/hooks/useNotify';
import { I } from '../../theme/icons';
import useStudentFields from './studentFields';
import { MORE_FIELDS, formErrors, schemaFor, toBody, toForm } from './studentSchema';
import { AdmissionYear, useAdmissionYear } from '../years/AdmissionYear';
import useMyClasses from './useMyClasses';

// What was typed for a new child when somebody opened a child of the list "already here?" to look: it is there again at the
// next "Add student". In memory only: names are not written to a shared phone.
let aside = null;

// Adding a child, for teachers, clerks and admins: essentials first, everything else under "More details". Later it is changed on the
// child's page (StudentDetails).
export default function StudentForm({ sectionId, onSubmit, onClose }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const { year, choice } = useAdmissionYear();
  const { sections, isSuccess } = useSections(year);
  const { mine, ids } = useMyClasses();
  const classes = sections.filter((s) => mine(s.id));
  const [more, setMore] = useState(false);
  const { control, getValues, handleSubmit, setError, setValue, formState } = useForm({
    resolver: zodResolver(schemaFor(true)),
    // The class that is open in the list, or the teacher's only class.
    defaultValues: toForm(null, sectionId && mine(sectionId) ? sectionId : ids.length === 1 ? ids[0] : null),
    shouldFocusError: false, // done below: the field may be inside the closed section
  });
  const f = useStudentFields({ control, classes, noClasses: isSuccess && !classes.length });

  // Returning children (migrant families) should be re-admitted, not added twice: check before the first save, and
  // again when the name or phone was changed after the warning.
  const [matches, setMatches] = useState([]);
  const checked = useRef(null);
  const [owner] = useState(() => `${session.get().userId}.${session.get().schoolId}`);
  const [back] = useState(() => (aside?.owner === owner ? aside : null));
  useEffect(() => {
    aside = null;
    if (!back) return;
    checked.current = back.checked;
    Object.entries(back.values).forEach(([k, v]) => setValue(k, v, { shouldDirty: true }));
  }, [back, setValue]);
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
    try {
      await onSubmit(toBody(values), key.current, year);
      onClose();
    } catch (e) {
      const err = formErrors(e);
      applyServerErrors(err, setError, t);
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

  return (
    <AppDialog onClose={onClose} unsaved={formState.isDirty} maxWidth="md" fullScreen={phone} aria-labelledby="student-form-title">
      <DialogTitle id="student-form-title">{t('students.add')}</DialogTitle>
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
          {choice && (
            <Grid size={{ xs: 12 }}>
              <AdmissionYear choice={choice} onChange={() => setValue('classSectionId', null)} />
            </Grid>
          )}
          {f.name}
          {f.classSectionId}
          {f.gender}
          {f.dob}
          {f.dobUnknown}
          {f.guardianName}
          {f.guardianRelation}
          {f.guardianPhone}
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
                {f.otherNames}
                {f.guardianPhone2}
                {f.fatherName}
                {f.motherName}
                {f.rollNumber}
                {f.address}
                {f.grNumber}
                {f.admissionDate}
                {f.bloodGroup}
                {f.aadhaar}
                {f.consentPhoto}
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
