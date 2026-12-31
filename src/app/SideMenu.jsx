import { useState } from 'react';
import { Link } from 'react-router';
import { Box, Button, ListItemIcon, Menu, MenuItem, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { I, Line } from '../theme/icons';
import { layer, press } from '../theme/theme';
import { SPRING } from '../shared/motion/springs';
import { useAuth } from './AuthContext';
import { useYear } from './YearContext';
import { isActive, newFor } from './nav';

export const WIDE = 272;
export const RAIL = 92;
const GROUPS = ['daily', 'setup', 'other'];
const KEY = 'ss.smallMenu';

// Pictures only, for more room on a small screen; this computer remembers it.
export function useSmallMenu() {
  const [small, set] = useState(() => {
    try {
      return localStorage.getItem(KEY) === '1';
    } catch {
      return false;
    }
  });
  const change = (on) => {
    set(on);
    try {
      localStorage.setItem(KEY, on ? '1' : '');
    } catch {
      /* storage blocked: the menu is wide again next time */
    }
  };
  return [small, change];
}

// One page of the menu. The coloured pill behind the open one grows from its middle.
const MenuLink = styled(Link)(({ theme: th }) => {
  const [pill, letters] = th.md.strong ? [th.md.primary, th.md.onPrimary] : [th.md.primaryContainer, th.md.onPrimaryContainer];
  return {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    minHeight: 47,
    padding: '4px 20px',
    borderRadius: 25,
    color: th.md.onSurfaceVariant,
    fontWeight: 600,
    fontSize: '1.02rem',
    lineHeight: 1.2,
    textDecoration: 'none',
    isolation: 'isolate',
    WebkitTapHighlightColor: 'transparent',
    ...layer,
    '&:focus-visible': { outline: `3px solid ${th.md.primary}`, outlineOffset: -3 },
    '&[aria-current]': { color: letters, fontWeight: 700 },
    '&::before': {
      content: '""',
      position: 'absolute',
      inset: 0,
      zIndex: -1,
      borderRadius: 25,
      backgroundColor: pill,
      transform: 'scaleX(.4)',
      opacity: 0,
      transition: `transform ${SPRING.fast}, opacity ${SPRING.fade}`,
    },
    '&[aria-current]::before': { transform: 'none', opacity: 1 },
  };
});

// What one adds most, from every page.
function NewButton({ small }) {
  const { t } = useTranslation();
  const { access } = useAuth();
  const { readOnly } = useYear();
  const [anchor, setAnchor] = useState(null);
  const items = newFor(access, readOnly);
  if (!items.length) return null;
  return (
    <Box sx={{ px: 1.5, pt: 1, pb: 1 }}>
      <Button
        variant="contained"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ ...press(20), minHeight: 62, minWidth: 68, px: small ? 0 : 2.75, gap: 1.25, fontSize: '1.15rem', fontWeight: 700 }}
      >
        <I.add sx={{ fontSize: 28 }} />
        <span className={small ? 'spoken' : undefined}>{t('nav.new')}</span>
      </Button>
      <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)} sx={{ '& .MuiMenu-paper': { mt: 1, minWidth: 260 } }}>
        {items.map((n) => {
          const Icon = I[n.icon];
          return (
            <MenuItem key={n.to} component={Link} to={n.to} onClick={() => setAnchor(null)} sx={{ fontWeight: 600 }}>
              <ListItemIcon>
                <Icon />
              </ListItemIcon>
              {t(n.key)}
            </MenuItem>
          );
        })}
      </Menu>
    </Box>
  );
}

export default function SideMenu({ items, pathname, small }) {
  const { t } = useTranslation();
  return (
    <>
      <NewButton small={small} />
      <Box component="nav" aria-label={t('common.menu')} sx={{ px: 1.5, pb: 2, display: 'grid', gap: '2px' }}>
        {GROUPS.flatMap((g, i) => {
          const list = items.filter((n) => n.group === g);
          if (!list.length) return [];
          return [
            i > 0 &&
              (small ? (
                <Box key={g} sx={{ height: 14 }} />
              ) : (
                <Typography key={g} sx={{ px: 2.5, pt: 1.75, pb: 0.5, fontWeight: 600, fontSize: '0.92rem', color: 'text.secondary' }}>
                  {t(`nav.groups.${g}`)}
                </Typography>
              )),
            ...list.map((n) => {
              const on = isActive(pathname, n.to);
              const Icon = (on ? I : Line)[n.icon];
              const name = t(`nav.${n.key}`);
              return (
                <MenuLink key={n.to} to={n.to} aria-current={on ? 'page' : undefined} title={small ? name : undefined}>
                  <Icon sx={{ fontSize: 26 }} />
                  <span className={small ? 'spoken' : undefined}>{name}</span>
                </MenuLink>
              );
            }),
          ];
        })}
      </Box>
    </>
  );
}
