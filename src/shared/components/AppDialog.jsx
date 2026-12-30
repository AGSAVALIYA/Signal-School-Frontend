import { createContext, useCallback, useContext } from 'react';
import { Button, Dialog } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useMayLeave, useWarnOnReload } from '../hooks/useUnsaved';

const CloseContext = createContext(null);

// Dialog for forms and important messages. Mount it to open it. A tap beside it does not throw away what was typed;
// Cancel, Escape and the phone's back button close it, after a question when `unsaved` is set.
// Its name comes from its title (`aria-labelledby`) or, without one, from `aria-label`.
export default function AppDialog({ onClose, unsaved = false, 'aria-label': label, slotProps, children, ...props }) {
  const mayLeave = useMayLeave();
  useWarnOnReload(unsaved);
  const close = useCallback(async () => (!unsaved || (await mayLeave(true))) && onClose(), [unsaved, mayLeave, onClose]);
  return (
    <CloseContext.Provider value={close}>
      <Dialog
        open
        onClose={(_, reason) => reason !== 'backdropClick' && close()}
        slotProps={{ ...slotProps, paper: { 'aria-label': label, ...slotProps?.paper } }}
        {...props}
      >
        {children}
      </Dialog>
    </CloseContext.Provider>
  );
}

// "Cancel" in such a dialog.
export function DialogCancel() {
  const { t } = useTranslation();
  const close = useContext(CloseContext);
  return <Button onClick={close}>{t('common.cancel')}</Button>;
}
