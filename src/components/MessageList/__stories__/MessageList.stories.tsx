import type { Meta, StoryObj } from '@storybook/react-vite';
import { MessageList } from '../index.js';

const meta = {
  title: 'Components/MessageList',
  component: MessageList,
  args: {
    messages: [
      {
        id: '1',
        type: 'system',
        createdAt: '2026-01-03T08:00:00Z',
        text: 'Today',
      },
      {
        id: '2',
        type: 'incoming',
        createdAt: '2026-01-03T08:25:00Z',
        text: 'Which order?',
        author: { id: '12', name: 'Alex' },
      },
      {
        id: '3',
        type: 'outgoing',
        createdAt: '2026-01-03T08:26:00Z',
        text: 'Order 42',
      },
    ],
    style: { maxWidth: 360 },
  },
} satisfies Meta<typeof MessageList>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const CustomBody: Story = {
  args: {
    renderBody: ({ message, defaultNode }) =>
      message.id === '3' ? (
        <strong>Order #42 · Headphones</strong>
      ) : (
        defaultNode
      ),
    renderMeta: ({ message, defaultNode }) => (
      <>
        {defaultNode}
        {message.type === 'outgoing' && 'Seen'}
      </>
    ),
  },
};
export const RightToLeft: Story = {
  args: {
    'dir': 'rtl',
    'aria-label': 'Conversation',
    'messages': [
      {
        id: '4',
        type: 'incoming',
        createdAt: '2026-01-03T08:25:00Z',
        text: 'Where is order ABC-42?',
      },
      {
        id: '5',
        type: 'outgoing',
        createdAt: '2026-01-03T08:26:00Z',
        text: '🚚 On its way',
      },
    ],
  },
};
