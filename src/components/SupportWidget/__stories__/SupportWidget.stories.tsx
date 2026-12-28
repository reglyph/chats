import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { useConversation } from '../../ChatContainer/__stories__/useConversation.js';
import { expect, fn } from 'storybook/test';
import { Avatar } from '../../Avatar/index.js';
import { AvatarGroup } from '../../AvatarGroup/index.js';
import { ChatContainer } from '../../ChatContainer/index.js';
import { ChatHeader } from '../../ChatHeader/index.js';
import { ChatInput } from '../../ChatInput/index.js';
import { MessageList, type ChatMessage } from '../../MessageList/index.js';
import {
  SupportWidget,
  type SupportWidgetProps,
  type LauncherRenderProps,
} from '../index.js';

const initial: ChatMessage[] = [
  {
    id: 'welcome',
    type: 'incoming',
    text: 'How can we help?',
    createdAt: '2026-03-04T10:00:00Z',
  },
];

function Example(props: SupportWidgetProps) {
  const [open, setOpen] = useState(props.open);
  const { messages, sendMessage } = useConversation(initial);
  const unreadCount = open ? 0 : props.unreadCount;

  function changeOpen(next: boolean) {
    setOpen(next);
    props.onOpenChange(next);
  }

  return (
    <div style={{ position: 'relative', maxInlineSize: 440, blockSize: 520 }}>
      <SupportWidget
        {...props}
        embedded
        open={open}
        unreadCount={unreadCount}
        onOpenChange={changeOpen}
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
          <ChatInput onSend={sendMessage} />
        </ChatContainer>
      </SupportWidget>
    </div>
  );
}

const meta = {
  title: 'Components/SupportWidget',
  component: SupportWidget,
  args: { open: false, onOpenChange: fn() },
  render: (args) => {
    const key = String(args.open);

    return <Example key={key} {...args} />;
  },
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
    renderLauncher,
  },
};

function renderLauncher({ buttonProps, open }: LauncherRenderProps) {
  const label = open ? 'Hide support' : 'Ask for help';

  return <button {...buttonProps}>{label}</button>;
}
