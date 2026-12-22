import { useCallback } from 'react';
import { Dialog } from '@mui/material';
import { useBackCloses, useMayLeave } from '../hooks/useUnsaved';

// Dialog for forms and important messages. Mount it to open it. A tap beside it does not throw away what was typed;
// Escape and the phone's back button close it, after a question when `unsaved` is set.
export default function AppDialog({ onClose, unsaved = false, children, ...props }) {
  const mayLeave = useMayLeave();
  const close = useCallback(async () => (!unsaved || (await mayLeave(true))) && onClose(), [unsaved, mayLeave, onClose]);
  useBackCloses(close);
  return (
    <Dialog open onClose={(_, reason) => reason !== 'backdropClick' && close()} {...props}>
      {children}
    </Dialog>
  );
}
