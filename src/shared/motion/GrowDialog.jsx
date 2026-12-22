import { forwardRef, useLayoutEffect, useRef } from 'react';
import { Fade } from '@mui/material';
import { useForkRef } from '@mui/material/utils';
import { dialogCloses, dialogFades, dialogOpens } from './motion';

const paperOf = (node) => node?.querySelector('.MuiDialog-paper');

// Transition of every dialog (set in the theme): it grows out of the button that opened it, and back into it.
export default forwardRef(function GrowDialog({ onEnter, onExit, timeout, ...props }, ref) {
  const node = useRef(null);
  const faded = useRef(false);
  const both = useForkRef(ref, node);
  // Most dialogs here are closed by taking them off the page.
  useLayoutEffect(
    () => () => {
      if (faded.current) return;
      const play = dialogCloses(paperOf(node.current));
      if (play) requestAnimationFrame(play);
    },
    [],
  );
  return (
    <Fade
      ref={both}
      {...props}
      timeout={{ enter: 0, exit: timeout?.exit ?? 130 }}
      onEnter={(el, appearing) => {
        dialogOpens(paperOf(el));
        faded.current = false;
        onEnter?.(el, appearing);
      }}
      onExit={(el) => {
        dialogFades(paperOf(el));
        faded.current = true;
        onExit?.(el);
      }}
    />
  );
});
