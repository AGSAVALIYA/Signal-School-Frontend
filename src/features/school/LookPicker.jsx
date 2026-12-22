import { useEffect, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { api } from '../../api/client';
import { useSend } from '../../api/hooks';
import { useAuth } from '../../app/AuthContext';
import { useAction } from '../../shared/hooks/useNotify';
import { LOOKS, LOOK_IDS, lookOf } from '../../theme/looks';
import { loadIcons, useLook } from '../../theme/LookContext';

const SAMPLE_ICONS = ['students', 'syllabus', 'marks'];

// A miniature of the app drawn in the look's own colours, fonts and icons.
function Preview({ id }) {
  const { t } = useTranslation();
  const look = LOOKS[id];
  const p = look.palette;
  const [icons, setIcons] = useState(null);
  useEffect(() => {
    let live = true;
    loadIcons(id).then(
      (x) => live && setIcons(x),
      () => {}, // no internet: the sample shows without its icons
    );
    return () => {
      live = false;
    };
  }, [id]);
  const line = `${look.bold ? 2 : 1}px solid ${p.divider}`;
  return (
    <Box aria-hidden sx={{ background: look.background, fontFamily: look.font, color: p.text.primary, border: line, overflow: 'hidden' }}>
      <Box sx={{ background: look.bar.bg, color: look.bar.fg, px: 1.5, py: 1, fontFamily: look.headingFont, fontWeight: 700, fontSize: 14 }}>
        {t('common.appName')}
      </Box>
      {look.bar.stripe && <Box sx={{ height: 4, background: look.bar.stripe }} />}
      <Box sx={{ bgcolor: look.now.bg, color: look.now.fg, p: 1.5 }}>
        <Box sx={{ fontFamily: look.headingFont, fontWeight: 700, fontSize: 18, mb: 1 }}>{t('look.sample')}</Box>
        <Box sx={{ bgcolor: '#fff', color: look.now.bg, borderRadius: `${look.buttonRadius}px`, py: 0.75, textAlign: 'center', fontSize: 13, fontWeight: 700 }}>
          {t('today.takeAttendance')}
        </Box>
      </Box>
      <Box sx={{ px: 1.5 }}>
        {SAMPLE_ICONS.map((k, i) => {
          const Icon = icons?.[k];
          return (
            <Box key={k} sx={{ display: 'flex', alignItems: 'center', gap: 1, height: 36, fontSize: 13, borderTop: i ? line : 0 }}>
              <Box sx={{ width: 20, height: 20, color: p.primary.main }}>{Icon && <Icon fontSize="small" />}</Box>
              {t(`nav.${k}`)}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

// School settings → Look: everyone in the school sees the chosen look. "Try it" changes this screen only, until saved.
export default function LookPicker({ school }) {
  const { t } = useTranslation();
  const run = useAction();
  const { refreshMe } = useAuth();
  const { look, setLook } = useLook();
  const saved = lookOf(school.theme);
  const save = useSend((theme) => api.patch('/school', { theme }), { invalidate: ['/school'] });
  const trying = look !== saved;
  // Leaving the page while trying a look goes back to the school's look.
  const savedRef = useRef(saved);
  useEffect(() => {
    savedRef.current = saved;
  }, [saved]);
  useEffect(() => () => void setLook(savedRef.current), [setLook]);

  const use = async () => {
    const id = look;
    const ok = await run(() => save.mutateAsync(id), t('look.saved', { name: t(`look.names.${id}`) }));
    if (ok) {
      await setLook(id);
      await refreshMe();
    }
  };

  return (
    <Stack sx={{ gap: 2 }}>
      <Typography sx={{ color: 'text.secondary' }}>{t('look.help')}</Typography>
      {trying && (
        <Box
          role="status"
          sx={{
            position: 'sticky',
            top: { xs: 56, sm: 64 },
            zIndex: 6,
            mx: 'calc(-1 * var(--page, 0px))',
            px: 'var(--page, 0px)',
            py: 1,
            display: 'flex',
            gap: 1,
            alignItems: 'center',
            flexWrap: 'wrap',
            bgcolor: 'background.default',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Typography sx={{ flex: '1 1 200px', fontWeight: 600 }}>{t('look.trying', { name: t(`look.names.${look}`) })}</Typography>
          <Button onClick={() => setLook(saved)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={use} disabled={save.isPending}>
            {t('look.use')}
          </Button>
        </Box>
      )}
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>
        {LOOK_IDS.map((id) => (
          <ButtonBase
            key={id}
            onClick={() => setLook(id, { persist: false })}
            aria-pressed={id === look}
            sx={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr)',
              gap: 1,
              alignContent: 'start',
              textAlign: 'left',
              borderRadius: 1,
              outline: id === look ? '3px solid' : 'none',
              outlineColor: 'primary.main',
              outlineOffset: 6,
            }}
          >
            <Preview id={id} />
            <span>
              <Typography variant="h3" component="h3">
                {t(`look.names.${id}`)}
              </Typography>
              {id === saved && <Typography sx={{ color: 'success.main', fontWeight: 600 }}>{t('look.current')}</Typography>}
              <Typography sx={{ color: 'text.secondary' }}>{t(`look.about.${id}`)}</Typography>
            </span>
          </ButtonBase>
        ))}
      </Box>
      {!trying && <Typography sx={{ color: 'text.secondary' }}>{t('look.tip')}</Typography>}
    </Stack>
  );
}
