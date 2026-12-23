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

export default function Chat({ variant = 'neutral', theme }: Props) {
  const dark = theme === 'dark';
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
      theme={variant === 'neutral' ? theme : variant}
      style={{
        width: '100%',
        height: 410,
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
