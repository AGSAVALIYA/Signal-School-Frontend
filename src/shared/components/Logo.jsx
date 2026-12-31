import { Avatar, Box, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

// Signal Shala and its parent organisation, Samarth Bharat Vyaspeeth. Both have an artwork in Marathi and one in English
// (public/, made from the original files of the organisation). A school may upload an own logo; until then it has
// Signal Shala's.
export const MARK = '/signal-shala-mark.svg'; // without the name: for small places
const inLanguage = (name, type, language) => `/${name}${language === 'mr' ? '-mr' : ''}.${type}`;

// An uploaded logo that cannot be loaded (its address is valid for some hours) gives way to ours.
const insteadOf = (own) => (e) => {
  const img = e.currentTarget;
  if (!img.src.endsWith(own)) img.src = own;
};

export function SchoolLogo({ src, alt = '', sx }) {
  const { i18n } = useTranslation();
  const own = inLanguage('signal-shala', 'svg', i18n.language);
  return <Box component="img" key={src} src={src || own} onError={insteadOf(own)} alt={alt} sx={{ display: 'block', objectFit: 'contain', ...sx }} />;
}

export function ParentLogo({ sx }) {
  const { t, i18n } = useTranslation();
  return (
    <Box
      component="img"
      src={inLanguage('samarth-bharat', 'webp', i18n.language)}
      alt={t('common.parentOrg')}
      sx={{ display: 'block', objectFit: 'contain', ...sx }}
    />
  );
}

// The round one in the bar at the top and in the settings.
export function SchoolMark({ src, sx }) {
  return (
    <Avatar key={src} alt="" src={src || undefined} sx={{ bgcolor: '#fff', p: '2px', flexShrink: 0, '& img': { objectFit: 'contain' }, ...sx }}>
      <Box component="img" src={MARK} alt="" sx={{ width: 1, height: 1 }} />
    </Avatar>
  );
}

// The head of what the school hands out: its logo, name and address, and the parent organisation.
export function Letterhead({ school, text, component }) {
  const size = { height: { xs: 48, sm: 92 }, maxWidth: { xs: 64, sm: 130 }, flexShrink: 0 };
  return (
    <Stack direction="row" sx={{ gap: 2, alignItems: 'center', mb: 3 }}>
      <SchoolLogo src={school.logoUrl} sx={size} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="h1" component={component}>
          {school.name}
        </Typography>
        <Typography sx={{ color: 'text.secondary' }}>{text}</Typography>
      </Box>
      <ParentLogo sx={size} />
    </Stack>
  );
}
