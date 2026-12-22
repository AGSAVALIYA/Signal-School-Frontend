import { useState } from 'react';
import { Box, Button, Card, CardContent, IconButton, Paper, Stack, TextField, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useMayLeave, useUnsaved } from '../../shared/hooks/useUnsaved';
import { useIcons } from '../../theme/LookContext';
import { addPasted, move, newChapter, toBody, toTree, unnamed } from './tree';

// Edits chapters/topics in place (ids kept), so teachers' "taught" ticks survive renames and reordering.
export default function SyllabusEditor({ chapters, onSave, onCancel, saving }) {
  const { t } = useTranslation();
  const I = useIcons();
  const confirm = useConfirm();
  const mayLeave = useMayLeave();
  const [start] = useState(() => (chapters.length ? toTree(chapters) : [newChapter()]));
  const [tree, setTree] = useState(start);
  const [tried, setTried] = useState(false);
  const changed = tree !== start;
  useUnsaved(changed);
  const nameless = unnamed(tree);
  const setChapter = (key, change) => setTree((tr) => tr.map((c) => (c.key === key ? change(c) : c)));
  const setTopics = (key, change) => setChapter(key, (c) => ({ ...c, topics: change(c.topics) }));

  const removeChapter = async (c) => {
    if (c.topics.length) {
      const ok = await confirm({
        title: t('syllabus.removeChapterConfirm', { name: c.name || t('syllabus.chapterName') }),
        text: t('syllabus.removeChapterText', { count: c.topics.length }),
        danger: true,
        confirmLabel: t('syllabus.removeChapter'),
      });
      if (!ok) return;
    }
    setTree((tr) => tr.filter((x) => x.key !== c.key));
  };
  const submit = () => {
    setTried(true);
    if (!nameless.size) onSave(toBody(tree));
  };

  return (
    <Stack sx={{ gap: 2 }}>
      {tree.map((c, i) => {
        const problem = tried && nameless.has(c.key);
        return (
          <Card key={c.key}>
            <CardContent>
              <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <TextField
                  label={t('syllabus.chapterName')}
                  value={c.name}
                  error={problem}
                  helperText={problem ? t('syllabus.chapterNameNeeded') : undefined}
                  onChange={(e) => setChapter(c.key, (x) => ({ ...x, name: e.target.value }))}
                  sx={{ flex: '1 1 220px' }}
                />
                <Box sx={{ display: 'flex', ml: 'auto', mt: 0.5 }}>
                  <IconButton aria-label={`${t('common.moveUp')}: ${c.name}`} disabled={!i} onClick={() => setTree((tr) => move(tr, i, -1))}>
                    <I.up />
                  </IconButton>
                  <IconButton
                    aria-label={`${t('common.moveDown')}: ${c.name}`}
                    disabled={i === tree.length - 1}
                    onClick={() => setTree((tr) => move(tr, i, 1))}
                  >
                    <I.down />
                  </IconButton>
                  <IconButton
                    aria-label={`${t('syllabus.removeChapter')}: ${c.name}`}
                    disabled={c.topics.some((x) => x.locked)}
                    onClick={() => removeChapter(c)}
                  >
                    <I.delete />
                  </IconButton>
                </Box>
              </Box>
              <Stack sx={{ gap: 1, mt: 2, pl: { sm: 2 } }}>
                {c.topics.map((x, j) => (
                  <Stack key={x.key} direction="row" sx={{ gap: 0.5, alignItems: 'center' }}>
                    <TextField
                      size="small"
                      multiline
                      value={x.content}
                      onChange={(e) => setTopics(c.key, (ts) => ts.map((y) => (y.key === x.key ? { ...y, content: e.target.value.replace(/\n/g, ' ') } : y)))}
                      slotProps={{ htmlInput: { 'aria-label': t('syllabus.topicN', { n: j + 1 }) } }}
                    />
                    <IconButton aria-label={`${t('common.moveUp')}: ${x.content}`} disabled={!j} onClick={() => setTopics(c.key, (ts) => move(ts, j, -1))}>
                      <I.up fontSize="small" />
                    </IconButton>
                    {x.locked ? (
                      <Tooltip title={t('syllabus.taughtLocked')}>
                        <Box role="img" aria-label={t('syllabus.taughtLocked')} sx={{ width: 44, flexShrink: 0, display: 'grid', placeItems: 'center' }}>
                          <I.lock color="disabled" />
                        </Box>
                      </Tooltip>
                    ) : (
                      <IconButton
                        aria-label={`${t('syllabus.removeTopic')}: ${x.content}`}
                        onClick={() => setTopics(c.key, (ts) => ts.filter((y) => y.key !== x.key))}
                      >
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
                  value={c.paste}
                  onChange={(e) => setChapter(c.key, (y) => ({ ...y, paste: e.target.value }))}
                />
                <Button
                  size="small"
                  startIcon={<I.add />}
                  onClick={() => setChapter(c.key, addPasted)}
                  disabled={!c.paste.trim()}
                  sx={{ alignSelf: 'flex-start' }}
                >
                  {t('syllabus.addTheseTopics')}
                </Button>
              </Stack>
            </CardContent>
          </Card>
        );
      })}
      <Button startIcon={<I.add />} variant="outlined" onClick={() => setTree((tr) => [...tr, newChapter()])} sx={{ alignSelf: 'flex-start' }}>
        {t('syllabus.addChapter')}
      </Button>
      <Paper
        elevation={4}
        sx={{ display: 'flex', gap: 1, p: 1, position: 'sticky', bottom: { xs: 'calc(80px + env(safe-area-inset-bottom, 0px))', md: 16 }, zIndex: 5 }}
      >
        <Button onClick={async () => (!changed || (await mayLeave(true))) && onCancel()} disabled={saving}>
          {t('common.cancel')}
        </Button>
        <Button variant="contained" size="large" onClick={submit} disabled={!changed || saving} sx={{ flex: 1 }}>
          {saving ? t('common.saving') : t('common.save')}
        </Button>
      </Paper>
    </Stack>
  );
}
