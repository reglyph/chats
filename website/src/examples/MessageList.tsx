import { useState } from 'react';
import { MessageList, type ChatMessage } from '@reglyph/chats';

type Variant = 'history' | 'attachment' | 'loading' | 'empty';

export default function History({
  variant = 'history',
}: {
  variant?: Variant;
}) {
  const [older, setOlder] = useState(false);
  const [failed, setFailed] = useState(true);
  const author = { id: '12', name: 'Alex' };
  const messages: ChatMessage[] = [
    {
      id: '1',
      type: 'incoming',
      author,
      createdAt: '2026-01-03T08:24:00Z',
      text: 'Welcome back!',
    },
    {
      id: '2',
      type: 'incoming',
      author,
      createdAt: '2026-01-03T08:25:00Z',
      text: 'Which order can I help with?',
    },
    {
      id: '3',
      type: 'outgoing',
      createdAt: '2026-01-03T08:26:00Z',
      text: 'Order #42',
      delivery: variant === 'history' && failed ? 'failed' : 'sent',
      attachment:
        variant === 'attachment'
          ? {
              id: 'file-42',
              kind: 'image',
              name: 'print.svg',
              size: 307,
              url: '/demos/landscape.svg',
              alt: 'Sun over mountain peaks',
            }
          : undefined,
    },
  ];

  return (
    <MessageList
      aria-label="Order history"
      messages={
        variant === 'loading' || variant === 'empty'
          ? []
          : messages.slice(older ? 0 : 1)
      }
      loading={variant === 'loading'}
      hasOlder={variant === 'history' && !older}
      onLoadOlder={() => setOlder(true)}
      onRetry={() => setFailed(false)}
      labels={{ empty: 'Start a conversation' }}
    />
  );
}
