import { useEffect, useState } from 'react';
import { Box, Fab, Portal } from '@mui/material';
import { SPRING } from '../motion/springs';
import { NAV_SPACE } from '../utils/layout';
import { I } from '../../theme/icons';

// True while the finger moves down the page: people read, and want to see as much of the list as possible.
function useReading() {
  const [reading, setReading] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const look = () => {
      const now = window.scrollY;
      if (Math.abs(now - last) < 16) return;
      setReading(now > last && now > 60);
      last = now;
    };
    window.addEventListener('scroll', look, { passive: true });
    return () => window.removeEventListener('scroll', look);
  }, []);
  return reading;
}

// The one thing to add on a page, always under the thumb (phones only). While the list is read only its picture stays.
export default function FloatingButton({ icon, label, ...props }) {
  const Icon = I[icon];
  const small = useReading();
  return (
    <>
      {/* Room under the last row, so that the button never covers it. */}
      <Box sx={{ display: { sm: 'none' }, height: 76 }} />
      {/* Beside the page, not in it: it stands still while the page slides in. */}
      <Portal>
        <Fab
          variant="extended"
          color="primary"
          sx={{ display: { sm: 'none' }, position: 'fixed', right: 16, bottom: `calc(14px + ${NAV_SPACE})`, zIndex: 9, minWidth: 60, px: 2.25 }}
          {...props}
        >
          <Icon />
          <Box component="span" sx={{ display: 'grid', gridTemplateColumns: small ? '0fr' : '1fr', transition: `grid-template-columns ${SPRING.normal}` }}>
            <Box component="span" sx={{ overflow: 'hidden', whiteSpace: 'nowrap', '&::before': { content: '"\\00a0\\00a0"' } }}>
              {label}
            </Box>
          </Box>
        </Fab>
      </Portal>
    </>
  );
}
