import { useState } from 'react';
import { IconButton, InputAdornment } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useIcons } from '../../theme/LookContext';

// The eye that shows a password while typing it: <TextField type={type} slotProps={{ input: { endAdornment: eye } }} />
export default function useShowPassword(shown = false) {
  const { t } = useTranslation();
  const I = useIcons();
  const [show, setShow] = useState(shown);
  const eye = (
    <InputAdornment position="end">
      <IconButton aria-label={t(show ? 'auth.hidePassword' : 'auth.showPassword')} onClick={() => setShow((s) => !s)} edge="end">
        {show ? <I.hide /> : <I.show />}
      </IconButton>
    </InputAdornment>
  );
  return { type: show ? 'text' : 'password', eye };
}
