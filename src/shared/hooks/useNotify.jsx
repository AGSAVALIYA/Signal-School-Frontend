import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { fmtDate } from '../utils/format';

const NotifyContext = createContext(null);

// "2027-04-30" in an error's details is written like every other date.
const readable = (params = {}) => Object.fromEntries(Object.entries(params).map(([k, v]) => [k, /^\d{4}-\d{2}-\d{2}$/.test(v) ? fmtDate(v) : v]));

// One app-wide snackbar. An error stays long enough to be read twice, and goes as soon as the next try works or another
// page opens (clear): it must not stand above a result that is right.
export function NotifyProvider({ children }) {
  const { t } = useTranslation();
  const [msg, setMsg] = useState(null);
  const close = () => setMsg(null);
  const api = useMemo(
    () => ({
      // `age`: only one that is older (ms); a page may open because of the error that it shows.
      clear: (age = 0) => setMsg((m) => (m?.severity === 'error' && Date.now() - m.at >= age ? null : m)),
      success: (text) => setMsg({ text, severity: 'success' }),
      info: (text) => setMsg({ text, severity: 'info' }),
      error: (err) =>
        setMsg({
          text: typeof err === 'string' ? err : t(`errors.${err?.code || 'INTERNAL'}`, { ...readable(err?.params), defaultValue: t('errors.INTERNAL') }),
          severity: 'error',
          at: Date.now(),
        }),
    }),
    [t],
  );
  return (
    <NotifyContext.Provider value={api}>
      {children}
      <Snackbar
        open={Boolean(msg)}
        onClose={(_, reason) => reason !== 'clickaway' && close()}
        autoHideDuration={msg?.severity === 'error' ? 20000 : 6000}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        {msg ? (
          <Alert severity={msg.severity} onClose={close} variant="filled" sx={{ fontSize: '1rem', alignItems: 'center' }}>
            {msg.text}
          </Alert>
        ) : (
          <span />
        )}
      </Snackbar>
    </NotifyContext.Provider>
  );
}

export const useNotify = () => useContext(NotifyContext);

// Wraps an async action: shows translated errors, returns undefined on failure.
export function useAction() {
  const notify = useNotify();
  return useCallback(
    async (fn, successText) => {
      try {
        const r = await fn();
        if (successText) notify.success(successText);
        else notify.clear();
        return r || true; // a delete answers with nothing
      } catch (err) {
        notify.error(err);
        return undefined;
      }
    },
    [notify],
  );
}
