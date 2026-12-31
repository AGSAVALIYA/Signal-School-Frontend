import { useId } from 'react';
import { Box, Rating } from '@mui/material';
import { useTranslation } from 'react-i18next';

const PATH = 'M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3 1.8 9.3l7.1-.9z';
export const GOLD = '#B45309';

// How good something was, one to five, to look at: also on paper, where it needs no font. A part of a star counts for averages.
// `blank`: also when there is no answer yet, to fill in by hand.
export function Stars({ value, size = 18, blank }) {
  const { t } = useTranslation();
  const id = useId();
  if (!value && !blank) return null;
  return (
    <Box
      component="span"
      role="img"
      aria-label={value ? t('work.starsOf', { value }) : t('work.notRated')}
      sx={{ display: 'inline-flex', verticalAlign: 'middle', gap: '1px', flexShrink: 0 }}
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const part = Math.round(Math.max(0, Math.min(1, (value ?? 0) - n + 1)) * 100);
        return (
          <svg key={n} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
            <linearGradient id={`${id}${n}`}>
              <stop offset={`${part}%`} stopColor={GOLD} />
              <stop offset={`${part}%`} stopColor={GOLD} stopOpacity="0" />
            </linearGradient>
            <path d={PATH} fill={`url(#${id}${n})`} stroke={GOLD} strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        );
      })}
    </Box>
  );
}

// The same to tap, with a word for what is chosen. A tap on the chosen star takes it away.
export function StarInput({ value, onChange, label, disabled }) {
  const { t } = useTranslation();
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
      <Rating
        name={useId()}
        value={value}
        onChange={(_, v) => onChange(v)}
        disabled={disabled}
        getLabelText={(n) => `${label}: ${n}, ${t(`work.words.${n}`)}`}
        sx={{ fontSize: '2.15rem', color: GOLD, '& .MuiRating-iconEmpty': { color: 'text.secondary' } }}
      />
      <Box component="span" sx={{ fontWeight: 600, color: value ? 'text.primary' : 'text.secondary' }}>
        {t(value ? `work.words.${value}` : 'work.notRated')}
      </Box>
    </Box>
  );
}
