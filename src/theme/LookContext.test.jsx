import { useEffect } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { Alert } from '@mui/material';
import { getContrastRatio } from '@mui/material/styles';
import { LookProvider, useLook } from './LookContext';
import { DEFAULT_LOOK, SWATCHES } from './look';

const hook = {};
function Page() {
  const { look, setLook } = useLook();
  useEffect(() => void (hook.setLook = setLook), [setLook]);
  return <p>{look.color}</p>;
}
const show = () =>
  render(
    <LookProvider>
      <Page />
      {['success', 'info', 'warning', 'error'].map((s) => (
        <Alert key={s} severity={s} variant="filled" data-testid={s} />
      ))}
    </LookProvider>,
  );
beforeEach(() => localStorage.clear());

it('of two quick taps the last one counts, also when the first one takes longer', async () => {
  show();
  // The code for other colours is loaded at the first use; the usual blue needs none.
  await act(async () => {
    const first = hook.setLook({ ...DEFAULT_LOOK, color: SWATCHES.purple });
    const second = hook.setLook(DEFAULT_LOOK);
    await Promise.all([first, second]);
  });
  expect(screen.getByText(DEFAULT_LOOK.color)).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('ss.look')).look).toEqual(DEFAULT_LOOK);
});

it('colours kept by an older version of the app, which had fewer shades, are not used', async () => {
  localStorage.setItem(
    'ss.look',
    JSON.stringify({ look: { ...DEFAULT_LOOK, color: SWATCHES.green }, colours: { primary: '#000000', onPrimaryContainer: '#000000' } }),
  );
  show();
  await waitFor(() => expect(screen.getByText(DEFAULT_LOOK.color)).toBeInTheDocument());
});

it('the sign of a message can be seen', () => {
  show();
  const hex = (rgb) => `#${rgb.match(/\d+/g).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`; // prettier-ignore
  for (const s of ['success', 'info', 'warning', 'error']) {
    const { color, backgroundColor } = getComputedStyle(screen.getByTestId(s).querySelector('.MuiAlert-icon'));
    expect(getContrastRatio(hex(color), hex(backgroundColor))).toBeGreaterThan(4);
  }
});
