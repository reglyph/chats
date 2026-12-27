import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { TypingIndicator } from '../index.js';

const meta = {
  title: 'Components/TypingIndicator',
  component: TypingIndicator,
  args: { children: 'Alex is typing…' },
} satisfies Meta<typeof TypingIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Custom: Story = {
  args: {
    children: (
      <>
        <strong>Support</strong> is writing a reply…
      </>
    ),
  },
};
export const Activity: Story = {
  render: function Activity(args) {
    const [active, setActive] = useState(false);

    function toggleTyping() {
      setActive(!active);
    }

    return (
      <>
        <TypingIndicator {...args}>{active && args.children}</TypingIndicator>
        <button type="button" aria-pressed={active} onClick={toggleTyping}>
          Simulate typing
        </button>
      </>
    );
  },
};
