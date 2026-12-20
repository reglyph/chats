import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatContainer } from '../../ChatContainer/index.js';
import { ChatScrollbar } from '../index.js';

const meta = {
  title: 'Components/ChatScrollbar',
  component: ChatScrollbar,
  args: {
    'aria-label': 'Order updates',
    'style': { maxWidth: 320, maxHeight: 140, paddingInline: 8 },
    'children': Array.from({ length: 20 }, (_, i) => (
      <p key={i}>Order #{i + 1} shipped</p>
    )),
  },
} satisfies Meta<typeof ChatScrollbar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Hidden: Story = {
  args: { withScrollbar: false },
};
export const ShortHistory: Story = {
  args: { children: 'One update' },
};
export const CustomTrack: Story = {
  render: (args) => (
    <ChatContainer
      theme="dark"
      aria-label="Orders"
      style={{
        'maxWidth': 320,
        '--rg-scrollbar-track': 'var(--rg-surface-muted)',
        '--rg-scrollbar-width': '8px',
        '--rg-scrollbar-thumb': 'var(--rg-accent)',
        '--rg-scrollbar-inset': '4px',
      }}
    >
      <ChatScrollbar {...args} />
    </ChatContainer>
  ),
};
