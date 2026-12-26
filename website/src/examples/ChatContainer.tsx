import { useState } from 'react';
import {
  Avatar,
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatMessage,
  type ChatTheme,
} from '@reglyph/chats';

type Props = { theme?: ChatTheme; variant?: 'neutral' | 'light' | 'dark' };

export default function Chat({ variant = 'neutral', theme = 'light' }: Props) {
  const dark = theme === 'dark';
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'incoming',
      text: 'Which order can I help with?',
      createdAt: '2026-01-03T08:25:00Z',
    },
    {
      id: '2',
      type: 'outgoing',
      text: 'Order #42',
      createdAt: '2026-01-03T08:26:00Z',
    },
    {
      id: '3',
      type: 'incoming',
      text: 'Your headphones are ready for pickup.',
      createdAt: '2026-01-03T08:27:00Z',
    },
  ]);

  return (
    <ChatContainer
      aria-label="Orders"
      theme={variant === 'neutral' ? theme : variant}
      height={410}
      style={{
        width: '100%',
        ...(variant === 'neutral' && {
          '--rg-accent': dark ? '#f4f4f4' : '#171717',
          '--rg-on-accent': dark ? '#050505' : '#fff',
          '--rg-surface': dark ? '#141414' : '#fff',
          '--rg-surface-muted': dark ? '#282828' : '#f5f5f5',
          '--rg-border': dark ? '#303030' : '#e5e5e5',
          '--rg-radius-message': '14px',
        }),
      }}
    >
      <ChatHeader
        heading="Taylor Reed"
        subtitle="Support"
        avatar={<Avatar decorative name="Taylor Reed" />}
      />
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
  );
}
