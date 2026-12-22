import { createContext, useCallback, useContext, useState } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';
import { useTranslation } from 'react-i18next';

const ConfirmContext = createContext(null);

// confirm({ title, text, confirmLabel, cancelLabel, danger }) → Promise<boolean>
export function ConfirmProvider({ children }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(null); // kept while the dialog fades out, so its text does not vanish first
  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        setState((previous) => {
          previous?.resolve(false);
          return { ...opts, resolve };
        });
        setOpen(true);
      }),
    [],
  );
  const done = (value) => {
    state?.resolve(value);
    setOpen(false);
  };
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog open={open} onClose={() => done(false)} maxWidth="xs" aria-labelledby="confirm-title" aria-describedby={state?.text ? 'confirm-text' : undefined}>
        <DialogTitle id="confirm-title">{state?.title}</DialogTitle>
        {state?.text && (
          <DialogContent>
            <DialogContentText id="confirm-text">{state.text}</DialogContentText>
          </DialogContent>
        )}
        <DialogActions sx={{ p: 2, gap: 1, flexWrap: 'wrap' }}>
          <Button onClick={() => done(false)} autoFocus={Boolean(state?.danger)}>
            {state?.cancelLabel || t('common.cancel')}
          </Button>
          <Button variant="contained" color={state?.danger ? 'error' : 'primary'} onClick={() => done(true)} autoFocus={!state?.danger}>
            {state?.confirmLabel || t('common.confirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
