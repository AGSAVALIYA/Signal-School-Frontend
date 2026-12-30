import { useEffect, useRef, useState } from 'react';
import { Box, Button, FormControlLabel, Slider, Stack, Switch, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { API_BASE } from '../../api/client';
import { PhotoInput } from '../../shared/components/PhotoPicker';
import Segments from '../../shared/components/Segments';
import { Badge, Hero, HeroButton, Tile, Tiles, counted } from '../../shared/components/cards';
import { Block, Section } from '../../shared/components/pieces';
import { useNotify } from '../../shared/hooks/useNotify';
import { SWATCHES, TONES } from '../../theme/look';
import { I } from '../../theme/icons';
import { pathOf } from '../../theme/shapes';
import { SPRING } from '../../shared/motion/springs';

const HUES = Array.from({ length: 13 }, (_, i) => i * 30);
const centre = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

function Swatch({ name, color, on, onClick }) {
  const { t } = useTranslation();
  return (
    <Box
      component="button"
      type="button"
      aria-label={t(`look.colors.${name}`)}
      title={t(`look.colors.${name}`)}
      aria-pressed={on}
      onClick={onClick}
      sx={{
        display: 'grid',
        placeItems: 'center',
        width: '100%',
        maxWidth: 64,
        aspectRatio: '1',
        p: 0,
        border: 0,
        bgcolor: 'transparent',
        color: '#fff',
        cursor: 'pointer',
        borderRadius: '50%',
        '& > *': { gridArea: '1 / 1' },
        '& path': { transition: `d ${SPRING.fast}` },
        '& .MuiSvgIcon-root': { fontSize: 30 },
        '&:focus-visible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      <Box component="svg" viewBox="0 0 100 100" aria-hidden sx={{ width: '100%' }}>
        <path fill={color} d={pathOf(on ? 'cookie' : 'circle')} style={{ d: `path("${pathOf(on ? 'cookie' : 'circle')}")` }} />
      </Box>
      {on && <I.done className="tick" />}
    </Box>
  );
}

// Any colour there is: one slider, no numbers. The app takes it when the finger lets go.
function AnyColour({ color, onPick }) {
  const { t } = useTranslation();
  const [tools, setTools] = useState(null);
  // Where the slider was put. It stays there while `color` is one that came from here: that arrives a moment later, and rounded,
  // so that quick arrow keys would jump back.
  const [put, setPut] = useState(null); // { hue, color, own: colours }
  useEffect(() => {
    let live = true;
    import('../../theme/colours').then(
      (m) => live && setTools(m),
      () => {}, // no internet: the ten colours above still work
    );
    return () => {
      live = false;
    };
  }, []);
  if (!tools) return <Box sx={{ height: 56 }} />;
  const mine = put?.own.includes(color) ? put : null;
  const move = (hue) => {
    const next = tools.fromHue(hue);
    setPut({ hue, color: next, own: [...(mine?.own ?? [color]), next] });
    return next;
  };
  return (
    <Slider
      aria-label={t('look.other')}
      min={0}
      max={359}
      step={3}
      value={mine?.hue ?? tools.hueOf(color)}
      onChange={(_, v) => move(v)}
      onChangeCommitted={(_, v) => onPick(move(v))}
      getAriaValueText={() => t('look.other')}
      sx={{
        display: 'block',
        width: 'calc(100% - 36px)',
        mx: '18px',
        height: 28,
        py: 1.75,
        '& .MuiSlider-track': { display: 'none' },
        '& .MuiSlider-rail': {
          opacity: 1,
          height: 28,
          borderRadius: 14,
          left: -18,
          width: 'calc(100% + 36px)',
          background: `linear-gradient(90deg, ${HUES.map((h) => tools.fromHue(h % 360)).join(', ')})`,
        },
        '& .MuiSlider-thumb': {
          width: 44,
          height: 44,
          bgcolor: mine?.color ?? color,
          border: '4px solid #fff',
          boxShadow: '0 1px 6px rgb(0 0 0 / .45)',
        },
      }}
    />
  );
}

// What it looks like: the real pieces of a teacher's first screen.
export function LookSample({ sx }) {
  const { t } = useTranslation();
  return (
    <Stack aria-hidden inert sx={{ gap: 1, ...sx }}>
      <Hero title={t('look.sample')} note={t('today.attendanceNotTaken')} level="p" badge={<Badge {...counted(t('students.count', { count: 28 }), 28)} />}>
        <HeroButton>{t('today.takeAttendance')}</HeroButton>
      </Hero>
      <Tiles>
        <Tile icon="students" tone="tertiary" shape="clover" label={t('nav.students')} />
        <Tile icon="note" shape="flower" label={t('today.classNote')} />
      </Tiles>
    </Stack>
  );
}

// Pictures in a storage of another company may be shown but not read by the app.
const readable = (url) => {
  const here = globalThis.location.href;
  return Boolean(url) && [new URL(API_BASE, here).origin, new URL(here).origin].includes(new URL(url, here).origin);
};

// The material of the app, made by oneself: one colour, how strong it shows, and "easier to read". There is no wrong choice:
// all shades are worked out from it so that everything stays readable. `onChange(look, at)`: at is where the finger was.
export default function LookEditor({ look, onChange, logoUrl }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const set = (part, at) => onChange({ ...look, ...part }, at);
  // Reading a picture takes a moment: what was tapped meanwhile stays, and nothing happens on a page that is closed.
  const latest = useRef(null);
  useEffect(() => {
    latest.current = set;
    return () => (latest.current = null);
  });

  const fromPicture = async (get) => {
    setBusy(true);
    try {
      const { colourOfPicture } = await import('../../theme/fromPicture');
      const color = await colourOfPicture(await get());
      if (color) {
        latest.current?.({ color });
        notify.clear();
      } else if (latest.current) notify.info(t('look.noColour'));
    } catch {
      if (latest.current) notify.error(t('look.pictureFailed'));
    } finally {
      setBusy(false);
    }
  };
  const fromLogo = () =>
    fromPicture(async () => {
      const res = await fetch(logoUrl);
      if (!res.ok) throw new Error('logo');
      return res.blob();
    });

  return (
    <Box sx={{ display: 'grid', gap: 3, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 340px' } }}>
      <Stack sx={{ gap: 3 }}>
        <Section title={t('look.color')}>
          <Block>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 1.25, justifyItems: 'center', maxWidth: 420, mx: 'auto' }}>
              {Object.entries(SWATCHES).map(([name, color]) => (
                <Swatch key={name} name={name} color={color} on={look.color === color} onClick={(e) => set({ color }, centre(e.currentTarget))} />
              ))}
            </Box>
            <Typography sx={{ mt: 2, fontWeight: 600 }}>{t('look.other')}</Typography>
            <AnyColour color={look.color} onPick={(color) => set({ color })} />
            <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mt: 1 }}>
              {readable(logoUrl) && (
                <Button variant="tonal" startIcon={<I.school />} disabled={busy} onClick={fromLogo}>
                  {t('look.fromLogo')}
                </Button>
              )}
              <PhotoInput onFile={(file) => fromPicture(async () => file)}>
                {(open) => (
                  <Button variant="tonal" startIcon={<I.photo />} disabled={busy} onClick={open}>
                    {t('look.fromPhoto')}
                  </Button>
                )}
              </PhotoInput>
            </Stack>
          </Block>
        </Section>
        <Section title={t('look.strength')}>
          <Segments
            data-find="colour-strength"
            kind="choice"
            aria-label={t('look.strength')}
            value={look.tone}
            onChange={(tone) => set({ tone })}
            items={TONES.map((k) => ({ value: k, label: t(`look.tones.${k}`) }))}
          />
        </Section>
        <Block data-find="strong">
          <FormControlLabel
            labelPlacement="start"
            sx={{ m: 0, width: '100%', gap: 2, justifyContent: 'space-between' }}
            control={<Switch checked={look.strong} onChange={(e) => set({ strong: e.target.checked }, centre(e.currentTarget))} />}
            label={
              <>
                <b>{t('look.strong')}</b>
                <Typography component="span" sx={{ display: 'block', color: 'text.secondary', fontSize: '0.95rem' }}>
                  {t('look.strongHelp')}
                </Typography>
              </>
            }
          />
        </Block>
      </Stack>
      {/* On a phone below the choices: the whole screen shows the new colour anyway. */}
      <LookSample />
    </Box>
  );
}
