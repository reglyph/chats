import type { Meta, StoryObj } from '@storybook/react-vite';
import { Message } from '../index.js';

const meta = {
  title: 'Components/Message',
  component: Message,
  args: { type: 'incoming' },
  argTypes: {
    type: {
      control: 'radio',
      options: ['incoming', 'outgoing', 'system'],
    },
  },
} satisfies Meta<typeof Message>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => {
    if (args.type === 'system') return <Message {...args}>Today</Message>;

    return (
      <Message {...args}>
        <Message.Sender name="Ari" />
        <Message.Body>Will the parcel arrive tomorrow?</Message.Body>
        <Message.Meta>
          <Message.Time dateTime="2026-03-15T13:05:00Z">13:05</Message.Time>
        </Message.Meta>
      </Message>
    );
  },
};

export const Conversation: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 8, maxWidth: 420 }}>
      <Message type="system">Today</Message>
      <Message type="incoming">
        <Message.Sender name="Ari" />
        <Message.Body>Is order #123 ready?</Message.Body>
        <Message.Meta>
          <Message.Time dateTime="2026-03-15T13:05:00Z">13:05</Message.Time>
        </Message.Meta>
      </Message>
      <Message type="outgoing">
        <Message.Body>Yes, you can pick it up today.</Message.Body>
        <Message.Meta>
          <Message.Time dateTime="2026-03-15T13:06:00Z">13:06</Message.Time>
          Seen
        </Message.Meta>
      </Message>
    </div>
  ),
};

export const LongText: Story = {
  render: () => (
    <div style={{ maxWidth: 280 }}>
      <Message type="incoming">
        <Message.Sender name="Sarah" />
        <Message.Body>{`Order reference:\n${'ABC123'.repeat(12)}`}</Message.Body>
        <Message.Meta>
          <Message.Time dateTime="2026-03-15T13:05:00Z">13:05</Message.Time>
        </Message.Meta>
      </Message>
    </div>
  ),
};

export const CustomBody: Story = {
  render: () => (
    <Message
      type="outgoing"
      style={{ backgroundColor: '#6648c8', color: '#fff', borderRadius: 12 }}
    >
      <Message.Body>
        <strong>Order #123</strong>
        <br />
        Ready for pickup
      </Message.Body>
      <Message.Meta>
        <Message.Time dateTime="2026-03-15T13:05:00Z">1:05 PM</Message.Time>
        Delivered
      </Message.Meta>
    </Message>
  ),
};
