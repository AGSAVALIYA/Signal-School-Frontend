import { useEffect, useState } from 'react';
import { Box, Button } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useAuth } from '../../app/AuthContext';
import { useNotify } from '../../shared/hooks/useNotify';
import { can } from '../../shared/utils/permissions';
import { inFours, masked } from './aadhaar';

const SECONDS = 60;

// The last 4 digits, and the whole number for a minute when somebody who may see it asks. It is kept nowhere: not with the other
// answers, not on the phone. `bare`: the last 4 digits stand in a box beside it already.
export default function AadhaarFact({ s, own, bare }) {
  const { t } = useTranslation();
  const { access } = useAuth();
  const notify = useNotify();
  const [number, setNumber] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!number) return undefined;
    const timer = setTimeout(() => setNumber(null), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [number]);
  const show = async () => {
    setBusy(true);
    try {
      const { data } = await api.get(`/students/${s.id}/aadhaar`);
      setNumber(data.aadhaar);
    } catch (err) {
      notify.error(err);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Box component="span" sx={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1 }}>
      <span role="status">{number ? inFours(number) : !bare && masked(s.aadhaarLast4)}</span>
      {s.hasAadhaar && own && can(access, 'students.aadhaar') && (
        <Button size="small" disabled={busy} onClick={number ? () => setNumber(null) : show} sx={bare ? undefined : { my: -1 }}>
          {t(number ? 'students.aadhaarHide' : bare ? 'students.aadhaarWhole' : 'students.aadhaarShow')}
        </Button>
      )}
    </Box>
  );
}
