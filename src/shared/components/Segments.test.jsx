import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { LookProvider } from '../../theme/LookContext';
import Segments from './Segments';

const items = ['a', 'b', 'c'].map((value) => ({ value, label: value.toUpperCase() }));
function Page({ start = 'a', ...props }) {
  const [value, setValue] = useState(start);
  return (
    <LookProvider>
      <Segments aria-label="Parts" items={items} value={value} onChange={setValue} {...props} />
    </LookProvider>
  );
}

it('tabs: one is open, and the arrow keys go round', () => {
  render(<Page />);
  const tab = (name) => screen.getByRole('tab', { name });
  expect(tab('A')).toHaveAttribute('aria-selected', 'true');
  fireEvent.click(tab('B'));
  expect(tab('B')).toHaveAttribute('aria-selected', 'true');
  expect(tab('A')).toHaveAttribute('tabindex', '-1');
  fireEvent.keyDown(tab('B'), { key: 'ArrowRight' });
  fireEvent.keyDown(tab('C'), { key: 'ArrowRight' });
  expect(tab('A')).toHaveFocus();
  expect(tab('A')).toHaveAttribute('aria-selected', 'true');
});

it('a choice without an answer yet can still be reached with the keyboard', () => {
  render(<Page kind="choice" start={null} />);
  expect(screen.getAllByRole('radio').map((r) => r.tabIndex)).toEqual([0, -1, -1]);
  expect(screen.queryByRole('radio', { checked: true })).toBeNull();
  // To the left of nothing is the last one.
  fireEvent.keyDown(screen.getByRole('radio', { name: 'A' }), { key: 'ArrowLeft' });
  expect(screen.getByRole('radio', { name: 'C' })).toBeChecked();
});
