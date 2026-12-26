import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn } from 'storybook/test';
import { Avatar } from '../../Avatar/index.js';
import { AvatarGroup } from '../../AvatarGroup/index.js';
import { ChatContainer } from '../../ChatContainer/index.js';
import { ChatHeader } from '../../ChatHeader/index.js';
import { ChatInput } from '../../ChatInput/index.js';
import { MessageList, type ChatMessage } from '../../MessageList/index.js';
import { SupportWidget, type SupportWidgetProps } from '../index.js';

function Example(props: SupportWidgetProps) {
  const [open, setOpen] = useState(props.open);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      type: 'incoming',
      text: 'How can we help?',
      createdAt: '2026-03-04T10:00:00Z',
    },
  ]);
  return (
    <div style={{ position: 'relative', maxInlineSize: 440, blockSize: 520 }}>
      <SupportWidget
        {...props}
        embedded
        open={open}
        unreadCount={open ? 0 : props.unreadCount}
        onOpenChange={(next) => {
          setOpen(next);
          props.onOpenChange(next);
        }}
      >
        <ChatContainer>
          <ChatHeader
            heading="Support"
            avatar={
              <AvatarGroup>
                <Avatar name="Mia Chen" />
                <Avatar name="Alex Morgan" />
              </AvatarGroup>
            }
          />
          <MessageList messages={messages} />
          <ChatInput
            onSend={({ text, replyToId }) => {
              const original = messages.find((row) => row.id === replyToId);
              const message: ChatMessage = {
                id: String(messages.length),
                replyTo: original && {
                  id: original.id,
                  state: 'available',
                  author: original.type === 'outgoing' ? 'You' : 'Support',
                  excerpt: original.text,
                },
                type: 'outgoing',
                text,
                createdAt: new Date().toISOString(),
              };
              setMessages((previous) => [...previous, message]);
            }}
          />
        </ChatContainer>
      </SupportWidget>
    </div>
  );
}

const meta = {
  title: 'Components/SupportWidget',
  component: SupportWidget,
  args: { open: false, onOpenChange: fn() },
  render: (args) => <Example key={String(args.open)} {...args} />,
} satisfies Meta<typeof SupportWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Minimized: Story = { args: { unreadCount: 2 } };
export const PreserveDraft: Story = {
  play: async ({ canvas, userEvent }) => {
    const launcher = canvas.getByRole('button', { name: 'Open support' });
    await userEvent.click(launcher);
    await expect(canvas.getByRole('dialog')).toHaveFocus();
    const field = canvas.getByRole('textbox');
    await userEvent.type(field, 'Pickup at six');
    await userEvent.keyboard('{Escape}');
    await expect(launcher).toHaveFocus();
    await userEvent.click(launcher);
    await expect(canvas.getByRole('textbox')).toHaveValue('Pickup at six');
  },
};
export const Open: Story = {
  args: { open: true, theme: 'dark', accent: 'red' },
};
export const CustomLauncher: Story = {
  args: {
    labels: { open: 'Ask for help', minimize: 'Hide support' },
    renderLauncher: ({ buttonProps, open }) => (
      <button {...buttonProps}>{open ? 'Hide support' : 'Ask for help'}</button>
    ),
  },
};
