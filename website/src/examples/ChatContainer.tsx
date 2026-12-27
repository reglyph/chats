import { useState } from 'react';
import {
  Avatar,
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  type ChatContainerProps,
  type ChatMessage,
  type ChatTheme,
  type Quote,
  type SendPayload,
} from '@reglyph/chats';

type Props = { theme?: ChatTheme; variant?: 'neutral' | 'light' | 'dark' };

export default function Chat({ variant = 'neutral', theme = 'light' }: Props) {
  const { messages, sendMessage } = useConversation();
  const activeTheme = variant === 'neutral' ? theme : variant;
  const style = variant === 'neutral' ? neutralStyle(theme) : { width: '100%' };

  return (
    <ChatContainer
      aria-label="Orders"
      theme={activeTheme}
      height={410}
      style={style}
    >
      <ChatHeader
        heading="Taylor Reed"
        subtitle="Support"
        avatar={<Avatar decorative name="Taylor Reed" />}
      />
      <MessageList messages={messages} />
      <ChatInput defaultValue="Thanks!" onSend={sendMessage} />
    </ChatContainer>
  );
}

function useConversation() {
  const [messages, setMessages] = useState(initialMessages);

  function sendMessage({ text, replyToId }: SendPayload) {
    const original = messages.find((row) => row.id === replyToId);
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      type: 'outgoing',
      text,
      createdAt: new Date().toISOString(),
      ...(original && { replyTo: quoteMessage(original) }),
    };

    setMessages((current) => [...current, message]);
  }

  return { messages, sendMessage };
}

function quoteMessage(message: ChatMessage): Quote {
  return {
    id: message.id,
    state: 'available',
    author: message.type === 'outgoing' ? 'You' : 'Support',
    excerpt: message.text,
  };
}

function neutralStyle(
  theme: ChatTheme,
): NonNullable<ChatContainerProps['style']> {
  const dark = theme === 'dark';

  return {
    'width': '100%',
    '--rg-accent': dark ? '#f4f4f4' : '#171717',
    '--rg-on-accent': dark ? '#050505' : '#fff',
    '--rg-surface': dark ? '#141414' : '#fff',
    '--rg-surface-muted': dark ? '#282828' : '#f5f5f5',
    '--rg-border': dark ? '#303030' : '#e5e5e5',
    '--rg-radius-message': '14px',
  };
}

const initialMessages: ChatMessage[] = [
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
];
