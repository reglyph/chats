import { useState } from 'react';
import { DialogList, type DialogSummary } from '@reglyph/chats';

const items: DialogSummary[] = [
  {
    id: 'orders',
    title: 'Alex Kim',
    preview: 'Can I pick up my order?',
    unreadCount: 2,
    status: 'online',
  },
  {
    id: 'returns',
    title: 'Sam Reed',
    preview: 'Thanks for the return label.',
    unreadCount: 0,
    status: 'offline',
  },
];

type Variant = 'browse' | 'loading' | 'empty' | 'error';

export default function Conversations({
  variant = 'browse',
}: {
  variant?: Variant;
}) {
  const [active, select] = useState('returns');
  const [retried, retry] = useState(false);
  const failed = variant === 'error' && !retried;

  return (
    <DialogList
      activeId={active}
      items={
        failed || variant === 'empty' || variant === 'loading' ? [] : items
      }
      loading={variant === 'loading'}
      error={failed && 'Unable to load conversations.'}
      onRetry={() => retry(true)}
      onSelect={select}
    />
  );
}
