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

export default function Support({ theme, variant = 'default' }: Props) {
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState('Thanks!');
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
      </SupportWidget>
    </div>
  );
}
