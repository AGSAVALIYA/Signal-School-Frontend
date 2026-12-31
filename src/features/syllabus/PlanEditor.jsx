import { useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { Blocks, BottomBar, Section } from '../../shared/components/pieces';
import { useMayLeave, useUnsaved } from '../../shared/hooks/useUnsaved';
import { monthName } from '../../shared/utils/format';
import { I } from '../../theme/icons';
import { addPasted, move, toBody, toMonths } from './plan';

// One month of the plan: its topics in order, and a box to type or paste more.
function Month({ m, onChange }) {
  const { t } = useTranslation();
  const setTopics = (change) => onChange((x) => ({ ...x, topics: change(x.topics) }));
  return (
    <Stack sx={{ gap: 1 }}>
      {m.topics.map((x, i) => (
        <Stack key={x.key} direction="row" sx={{ gap: 0.5, alignItems: 'center' }}>
          <TextField
            size="small"
            multiline
            value={x.content}
            onChange={(e) => setTopics((ts) => ts.map((y) => (y.key === x.key ? { ...y, content: e.target.value.replace(/\n/g, ' ') } : y)))}
            slotProps={{ htmlInput: { 'aria-label': `${monthName(m.month)}, ${t('syllabus.topicN', { n: i + 1 })}`, maxLength: 500 } }}
          />
          <IconButton aria-label={`${t('common.moveUp')}: ${x.content}`} disabled={!i} onClick={() => setTopics((ts) => move(ts, i, -1))}>
            <I.up fontSize="small" />
          </IconButton>
          {x.locked ? (
            <Tooltip title={t('syllabus.taughtLocked')}>
              <Box role="img" aria-label={t('syllabus.taughtLocked')} sx={{ width: 44, flexShrink: 0, display: 'grid', placeItems: 'center' }}>
                <I.lock color="disabled" />
              </Box>
            </Tooltip>
          ) : (
            <IconButton aria-label={`${t('syllabus.removeTopic')}: ${x.content}`} onClick={() => setTopics((ts) => ts.filter((y) => y.key !== x.key))}>
              <I.delete fontSize="small" />
            </IconButton>
          )}
        </Stack>
      ))}
      <TextField
        size="small"
        multiline
        minRows={2}
        label={t('syllabus.addTopics')}
        helperText={t('syllabus.pasteHint')}
        value={m.paste}
        onChange={(e) => onChange((x) => ({ ...x, paste: e.target.value }))}
        sx={{ mt: 1 }}
      />
      <Button size="small" startIcon={<I.add />} onClick={() => onChange(addPasted)} disabled={!m.paste.trim()} sx={{ alignSelf: 'flex-start' }}>
        {t('syllabus.addTheseTopics')}
      </Button>
    </Stack>
  );
}

// Changes the plan of a subject for the whole year, month by month, and keeps the ids, so that what is taught stays so. Classes
// with the same plan are changed together, unless the principal says otherwise.
export default function PlanEditor({ data, open, onSave, onCancel, saving }) {
  const { t } = useTranslation();
  const mayLeave = useMayLeave();
  const [start] = useState(() => toMonths(data.months, data.topics));
  const [plan, setPlan] = useState(start);
  const [startFor] = useState(() => data.others.filter((o) => o.same).map((o) => o.id));
  const [alsoFor, setAlsoFor] = useState(startFor);
  const changed = plan !== start || alsoFor !== startFor;
  useUnsaved(changed);
  const setMonth = (month, change) => setPlan((p) => p.map((m) => (m.month === month ? change(m) : m)));
  return (
    <Stack sx={{ gap: 3 }}>
      {data.others.length > 0 && (
        <Section title={t('syllabus.alsoFor')} note={t('syllabus.alsoForHelp')}>
          <Box role="group" aria-label={t('syllabus.alsoFor')} sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
            {data.others.map((o) => (
              <FormControlLabel
                key={o.id}
                label={o.sectionName}
                control={
                  <Checkbox
                    checked={alsoFor.includes(o.id)}
                    onChange={(e) => setAlsoFor((ids) => (e.target.checked ? [...ids, o.id] : ids.filter((x) => x !== o.id)))}
                  />
                }
              />
            ))}
          </Box>
        </Section>
      )}
      <Blocks>
        {plan.map((m) => (
          <Accordion key={m.month} defaultExpanded={m.month === open} slotProps={{ transition: { unmountOnExit: true } }}>
            <AccordionSummary expandIcon={<I.expand />}>
              <Typography sx={{ fontWeight: 700, flex: 1 }}>{monthName(m.month)}</Typography>
              <Typography sx={{ color: 'text.secondary', mr: 1 }}>{t('syllabus.topicCount', { count: m.topics.length })}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Month m={m} onChange={(change) => setMonth(m.month, change)} />
            </AccordionDetails>
          </Accordion>
        ))}
      </Blocks>
      <BottomBar>
        <Button onClick={async () => (!changed || (await mayLeave(true))) && onCancel()} disabled={saving}>
          {t('common.cancel')}
        </Button>
        <Button variant="contained" size="large" onClick={() => onSave({ topics: toBody(plan), alsoFor })} disabled={!changed || saving} sx={{ flex: 1 }}>
          {saving ? t('common.saving') : t('common.save')}
        </Button>
      </BottomBar>
    </Stack>
  );
}
