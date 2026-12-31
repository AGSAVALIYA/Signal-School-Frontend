import { useId, useState } from 'react';
import { ListItemIcon, Menu, MenuItem } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useNotify } from '../../shared/hooks/useNotify';
import { I } from '../../theme/icons';
import { prepare } from './files';

const WAYS = [
  ['camera', 'common.takePhoto', { accept: 'image/*', capture: 'environment' }],
  ['upload', 'common.choosePhoto', { accept: 'image/*', multiple: true }],
  ['pdf', 'health.choosePdf', { accept: 'application/pdf,.pdf', multiple: true }],
];
const touch = () => window.matchMedia?.('(pointer: coarse)').matches;

// Camera, gallery or a PDF on a phone; on a computer one window for all of them. `children(open, busy)` is the button.
export default function FileInput({ onFiles, children }) {
  const { t } = useTranslation();
  const notify = useNotify();
  const id = useId();
  const [anchor, setAnchor] = useState(null);
  const [busy, setBusy] = useState(false);
  const choose = (way) => {
    setAnchor(null);
    document.getElementById(`${id}${way}`).click();
  };
  const picked = async (e) => {
    const chosen = [...e.target.files];
    e.target.value = ''; // the same file can be chosen again
    if (!chosen.length) return;
    setBusy(true);
    try {
      const ready = await Promise.all(chosen.map(prepare));
      const problem = ready.find((x) => x.problem);
      if (problem) notify.error({ code: problem.problem });
      const files = ready.map((x) => x.file).filter(Boolean);
      if (files.length) await onFiles(files);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <input id={`${id}any`} type="file" accept="image/*,application/pdf,.pdf" multiple hidden onChange={picked} data-testid="health-files" />
      {WAYS.map(([icon, , attributes]) => (
        <input key={icon} id={`${id}${icon}`} type="file" {...attributes} hidden onChange={picked} />
      ))}
      {children((e) => (touch() ? setAnchor(e.currentTarget) : choose('any')), busy)}
      <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}>
        {WAYS.map(([icon, words]) => {
          const Icon = I[icon];
          return (
            <MenuItem key={icon} onClick={() => choose(icon)} sx={{ minHeight: 48 }}>
              <ListItemIcon>
                <Icon />
              </ListItemIcon>
              {t(words)}
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
}
