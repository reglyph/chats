import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from '../../Avatar/index.js';
import { Message } from '../../Message/index.js';
import { MessageGroup } from '../index.js';

const meta = {
  title: 'Components/MessageGroup',
  component: MessageGroup,
  args: {
    style: { maxWidth: 360 },
    avatar: <Avatar name="Taylor Reed" decorative />,
    children: (
      <>
        <Message type="incoming">
          <Message.Sender name="Taylor Reed" />
          <Message.Body>Welcome back!</Message.Body>
        </Message>
        <Message type="incoming">
          <Message.Body>How can I help?</Message.Body>
        </Message>
      </>
    ),
  },
} satisfies Meta<typeof MessageGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithoutAvatar: Story = {
  args: { avatar: null, style: { maxWidth: 180 } },
};
export const Outgoing: Story = {
  args: {
    type: 'outgoing',
    avatar: <Avatar name="Alex" variant="rounded" />,
    children: (
      <Message type="outgoing">
        <Message.Body>
          Can I track <strong>order #42</strong>?
        </Message.Body>
      </Message>
    ),
  },
};
