import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { LookProvider } from '../../theme/LookContext';
import LanguagePicker from './LanguagePicker';
import { saveLanguage } from '../../api/language';

vi.mock('../../api/language', async (original) => ({ ...(await original()), saveLanguage: vi.fn() }));

// At the login the marked language is only the phone's. Somebody who taps it wants it, whatever was saved in the profile.
it('a tap on the language that is already marked counts as a choice', () => {
  render(
    <LookProvider>
      <LanguagePicker />
    </LookProvider>,
  );
  fireEvent.click(screen.getByRole('radio', { checked: true }));
  expect(saveLanguage).toHaveBeenCalledWith('en');
});
