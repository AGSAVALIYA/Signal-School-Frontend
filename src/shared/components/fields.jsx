import { Controller } from 'react-hook-form';
import { Checkbox, FormControlLabel, MenuItem, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';

// A button beside a field stands level with its box, not with the name above it: sx={BESIDE}.
export const BESIDE = { mt: 'calc(1.3rem + 6px)' };

// The name of a field that must be filled in, with its red star (which `aria-required` says to those who listen).
const Needed = ({ children }) => (
  <>
    {children}{' '}
    <span className="MuiFormLabel-asterisk" aria-hidden>
      *
    </span>
  </>
);

// TextField bound to react-hook-form; error codes (client or server) are translated. `type="number"`: a text box for a number
// (see typedNumber), whose schema turns the text into the number.
export function Field({ control, name, label, select, options = [], type = 'text', required, helperText, slotProps, ...rest }) {
  const { t } = useTranslation();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { ref, ...field }, fieldState }) => (
        <TextField
          {...field}
          inputRef={ref} // the box itself, so that a wrong field gets the cursor
          value={field.value ?? ''}
          onChange={(e) => field.onChange(select && type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value)}
          label={required ? <Needed>{label}</Needed> : label}
          type={type === 'number' ? 'text' : type}
          select={select}
          error={Boolean(fieldState.error)}
          helperText={
            fieldState.error ? fieldState.error.text || t(`fieldErrors.${fieldState.error.message}`, { defaultValue: t('fieldErrors.INVALID') }) : helperText
          }
          {...rest}
          slotProps={{
            ...slotProps,
            htmlInput: { ...(required && { 'aria-required': true }), ...(type === 'number' && { inputMode: 'numeric' }), ...slotProps?.htmlInput },
            inputLabel: type === 'date' ? { shrink: true, ...slotProps?.inputLabel } : slotProps?.inputLabel,
          }}
        >
          {select &&
            options.map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
        </TextField>
      )}
    />
  );
}

// Copies server field errors ({ field: CODE }) onto a react-hook-form instance. With `t`, a number that somebody else has says whose it
// is, at the box: "Register number SS-12 already belongs to Asha".
export function applyServerErrors(err, setError, t) {
  const text = t && err?.params?.name ? t(`errors.${err.code}`, { ...err.params, defaultValue: '' }) : undefined;
  Object.entries(err?.fields || {}).forEach(([field, code]) =>
    setError(field, { message: code, ...(code === 'DUPLICATE' && text && { text }) }, { shouldFocus: true }),
  );
}

// Checkbox bound to react-hook-form.
export function CheckField({ control, name, label }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <FormControlLabel control={<Checkbox checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />} label={label} />
      )}
    />
  );
}
