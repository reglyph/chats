import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ChatPopup } from '../index.js';

function Actions() {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        Actions
      </button>
      {anchor && (
        <ChatPopup
          aria-label="Message actions"
          anchor={anchor}
          dismiss={() => setAnchor(null)}
        >
          <button type="button" onClick={() => setAnchor(null)}>
            Close
          </button>
        </ChatPopup>
      )}
    </>
  );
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
  },
};
