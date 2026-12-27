import { useState } from 'react';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  MessageList,
  SupportWidget,
  type ChatMessage,
  type ChatTheme,
  type Quote,
  type SendPayload,
} from '@reglyph/chats';

type Props = { theme?: ChatTheme; variant?: 'default' | 'unread' };

export default function Support({
  theme = 'light',
  variant = 'default',
}: Props) {
  const [open, setOpen] = useState(true);
  const { messages, sendMessage } = useConversation();
  const unreadCount = variant === 'unread' && !open ? 3 : 0;

  return (
    <div style={{ position: 'relative', height: 440 }}>
      <SupportWidget
        embedded
        open={open}
        onOpenChange={setOpen}
        theme={theme}
        unreadCount={unreadCount}
        style={{ '--rg-widget-inset': '4px' }}
      >
        <ChatContainer>
          <ChatHeader heading="Order support" />
          <MessageList messages={messages} />
          <ChatInput defaultValue="Thanks!" onSend={sendMessage} />
        </ChatContainer>
      </SupportWidget>
    </div>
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

const initialMessages: ChatMessage[] = [
  {
    id: '1',
    type: 'incoming',
    text: 'Your order is ready for pickup.',
    createdAt: '2026-01-03T08:27:00Z',
  },
];
