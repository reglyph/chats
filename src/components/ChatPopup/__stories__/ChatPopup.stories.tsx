import { useState, type MouseEvent } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ChatPopup } from '../index.js';

function Actions() {
  const { anchor, toggle, dismiss, close } = useActionsPopup();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={toggle}
      >
        Actions
      </button>
      {anchor && (
        <ChatPopup
          aria-label="Message actions"
          anchor={anchor}
          dismiss={dismiss}
        >
          <button type="button" onClick={close}>
            Close
          </button>
        </ChatPopup>
      )}
    </>
  );
}

function useActionsPopup() {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    setAnchor(anchor ? null : event.currentTarget);
  }

  function dismiss() {
    setAnchor(null);
  }

  function close() {
    dismiss();
    anchor?.focus({ preventScroll: true });
  }

  return { anchor, toggle, dismiss, close };
}

const meta = {
  title: 'Components/ChatPopup',
  component: Actions,
} satisfies Meta<typeof Actions>;

export default meta;
export const Keyboard: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' });

    await userEvent.click(trigger);
    await expect(canvas.getByRole('dialog')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Enter}{Tab}');
    await expect(canvas.getByRole('button', { name: 'Close' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
    await expect(trigger).toHaveFocus();
  },
};
