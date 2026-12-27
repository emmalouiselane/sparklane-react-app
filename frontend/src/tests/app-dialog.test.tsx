import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AppDialog from '../components/app-dialog';

test('dialogs receive focus, close with Escape and restore focus to their trigger', async () => {
  function Example() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>Open summary</button>
        {open && (
          <AppDialog
            contentClassName="example"
            labelledBy="summary-heading"
            onClose={() => setOpen(false)}
          >
            <h2 id="summary-heading">Summary</h2>
            <button onClick={() => setOpen(false)}>Close summary</button>
          </AppDialog>
        )}
      </>
    );
  }
  render(<Example />);
  const trigger = screen.getByRole('button', { name: 'Open summary' });
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = await screen.findByRole('dialog', { name: 'Summary' });
  expect(dialog.contains(document.activeElement)).toBe(true);
  fireEvent.keyDown(dialog, { key: 'Escape', keyCode: 27 });
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(document.activeElement).toBe(trigger);
});

test('a dialog with a pending save does not dismiss with Escape', () => {
  const close = jest.fn();
  render(
    <AppDialog
      contentClassName="example"
      labelledBy="saving-heading"
      onClose={close}
      dismissible={false}
    >
      <h2 id="saving-heading">Saving</h2>
    </AppDialog>
  );
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape', keyCode: 27 });
  expect(close).not.toHaveBeenCalled();
});
