import { Box, Button, CircularProgress, IconButton, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useConfirm } from '../../shared/hooks/useConfirm';
import { useNotify } from '../../shared/hooks/useNotify';
import { I } from '../../theme/icons';
import { canKeep, dropBook, keepBook, sizeToKeep, stopKeeping, useKept } from './store';
import { megabytes } from './useBooks';

// Gets the whole book onto this phone, shows how far it is, and takes it away again. `small`: only the picture.
export default function KeepButton({ book, small, sx }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const confirm = useConfirm();
  const { kept, busy } = useKept();
  if (!canKeep) return null;
  const load = busy[book.id];
  const here = kept.includes(book.id);
  const percent = load && Math.round((100 * load.done) / load.total);
  const words = load ? t('books.keeping', { percent }) : here ? t('books.kept') : t('books.keep', { size: megabytes(sizeToKeep(book)) });
  const act = async () => {
    if (load) return stopKeeping(book.id);
    if (here) {
      if (await confirm({ title: t('books.dropTitle'), text: t('books.dropText'), confirmLabel: t('books.drop') })) await dropBook(book.id);
      return;
    }
    try {
      await keepBook(book);
    } catch (err) {
      notify.error(t(err.code === 'NO_SPACE' ? 'books.noSpace' : 'books.keepFailed'));
    }
  };
  const icon = load ? (
    <Box component="span" sx={{ display: 'grid', '& > *': { gridArea: '1 / 1' }, placeItems: 'center' }}>
      <CircularProgress variant="determinate" value={percent} size={22} thickness={5} color="inherit" aria-hidden />
      <I.close sx={{ fontSize: 13 }} />
    </Box>
  ) : (
    <I.offlinePin color={here ? 'success' : 'inherit'} />
  );
  if (small)
    return (
      <Tooltip title={words}>
        <IconButton onClick={act} aria-label={load ? `${words}. ${t('books.stop')}` : words} color="inherit" sx={sx}>
          {icon}
        </IconButton>
      </Tooltip>
    );
  return (
    <Button size="small" onClick={act} startIcon={icon} color={here ? 'success' : 'primary'} sx={sx}>
      {words}
    </Button>
  );
}
