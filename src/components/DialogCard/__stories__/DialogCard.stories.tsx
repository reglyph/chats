import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { DialogCard } from '../index.js';

const meta = {
  title: 'Components/DialogCard',
  component: DialogCard,
  args: {
    item: {
      id: 'a',
      title: 'Alex Morgan',
      status: 'online',
      updatedAt: '2026-03-04T20:30:00Z',
      preview: 'On my way!',
      unreadCount: 1,
    },
    onSelect: fn(),
    style: { maxWidth: 320 },
  },
} satisfies Meta<typeof DialogCard>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Narrow: Story = {
  args: {
    active: true,
    item: {
      ...meta.args.item,
      title: 'Alexandra Rivera-Kensington',
      preview: 'Is the order available for collection today?',
      unreadCount: 12,
      status: 'dnd',
    },
    style: { maxWidth: 220 },
  },
};
export const Pinned: Story = {
  args: {
    badge: 'Pinned',
    error: 'Could not send message',
    formatTime: () => 'Yesterday',
  },
};
