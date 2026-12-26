import { useState } from 'react';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  SupportWidget,
  type ChatMessage,
  type ChatTheme,
} from '@reglyph/chats';

type Props = { theme?: ChatTheme; variant?: 'default' | 'unread' };

export default function Support({
  theme = 'light',
  variant = 'default',
}: Props) {
  const [open, setOpen] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'incoming',
      text: 'Your order is ready for pickup.',
      createdAt: '2026-01-03T08:27:00Z',
    },
  ]);

  return (
    <div style={{ position: 'relative', height: 440 }}>
      <SupportWidget
        embedded
        open={open}
        onOpenChange={setOpen}
        theme={theme}
        unreadCount={variant === 'unread' && !open ? 3 : 0}
        style={{ '--rg-widget-inset': '4px' }}
      >
        <ChatContainer>
          <ChatHeader heading="Order support" />
          <MessageList messages={messages} />
          <ChatInput
            defaultValue="Thanks!"
            onSend={({ text, replyToId }) => {
              // Simulate the confirmed row returned by the API.
              const original = messages.find((row) => row.id === replyToId);
              const message: ChatMessage = {
                id: String(messages.length + 1),
                type: 'outgoing',
                text,
                createdAt: new Date().toISOString(),
                ...(original && {
                  replyTo: {
                    id: original.id,
                    state: 'available',
                    author: original.type === 'outgoing' ? 'You' : 'Support',
                    excerpt: original.text,
                  },
                }),
              };
              setMessages((rows) => [...rows, message]);
            }}
          />
        </ChatContainer>
      </SupportWidget>
    </div>
  );
}
