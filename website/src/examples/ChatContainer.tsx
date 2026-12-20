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

type Props = { theme?: ChatTheme; variant?: 'teal' | 'light' | 'dark' };

export default function Chat({ variant = 'teal', theme }: Props) {
  const [draft, setDraft] = useState('Thanks!');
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
      theme={variant === 'teal' ? theme : variant}
      style={{
        width: '100%',
        height: 410,
        ...(variant === 'teal' && {
          '--rg-accent': '#08776b',
          '--rg-on-accent': '#fff',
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
        value={draft}
        onValueChange={setDraft}
        onSend={({ text }) => {
          const id = crypto.randomUUID();
          const createdAt = new Date().toISOString();
          setMessages((rows) => [
            ...rows,
            { id, createdAt, type: 'outgoing', text },
          ]);
          setDraft('');
        }}
      />
    </ChatContainer>
  );
}
