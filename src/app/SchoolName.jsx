import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Box, Button, Menu, MenuItem, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAuth } from './AuthContext';
import { I } from '../theme/icons';
import { useMayLeave } from '../shared/hooks/useUnsaved';
import { useNotify } from '../shared/hooks/useNotify';

// The school in the bar above. Whoever works in several schools changes between them here, from every page.
export default function SchoolName() {
  const { t } = useTranslation();
  const { me, school, switchSchool } = useAuth();
  const navigate = useNavigate();
  const mayLeave = useMayLeave();
  const notify = useNotify();
  const [anchor, setAnchor] = useState(null);
  const letters = { fontWeight: 700, fontSize: { xs: '1.05rem', sm: '1.2rem' }, lineHeight: 1.25 };
  const place = { flex: { xs: 1, md: '0 1 auto' }, minWidth: 0, maxWidth: { md: 300 }, mr: { md: 1.5 } };
  if (!(me?.schools.length > 1))
    return (
      <Typography component="div" noWrap sx={{ ...place, ...letters }}>
        {school?.name}
      </Typography>
    );
  const go = async (s) => {
    setAnchor(null);
    if (s.id === school?.id || !(await mayLeave())) return;
    switchSchool(s.id);
    navigate('/'); // the page of a child or a class belongs to the school before
    notify.success(t('school.switched', { name: s.name }));
  };
  return (
    <Box sx={place}>
      <Button
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={(e) => setAnchor(e.currentTarget)}
        endIcon={<I.unfold />}
        sx={{ ...letters, maxWidth: '100%', px: 2, color: 'text.primary', bgcolor: 'background.paper' }}
      >
        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {school?.name}
        </Box>
      </Button>
      <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}>
        {me.schools.map((s) => (
          <MenuItem key={s.id} selected={s.id === school?.id} onClick={() => go(s)}>
            {s.name}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
