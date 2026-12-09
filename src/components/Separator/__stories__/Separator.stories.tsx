import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatContainer } from '../../ChatContainer/index.js';
import { Separator } from '../index.js';

const meta = {
  title: 'Components/Separator',
  component: Separator,
  args: { children: 'New messages', style: { maxWidth: 360 } },
} satisfies Meta<typeof Separator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NarrowDate: Story = {
  args: {
    children: <time dateTime="2026-01-03">Saturday, January 3</time>,
    style: { maxWidth: 120 },
  },
};
export const Dark: Story = {
  render: (args) => (
    <ChatContainer
      aria-label="Conversation"
      theme="dark"
      style={{ maxWidth: 360, padding: 16 }}
    >
      <Separator {...args} />
    </ChatContainer>
  ),
};
