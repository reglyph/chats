import { useState } from 'react';
import { DialogList, type DialogSummary } from '@reglyph/chats';

type Variant = 'browse' | 'loading' | 'empty' | 'error';

export default function Conversations({
  variant = 'browse',
}: {
  variant?: Variant;
}) {
  const { active, select, dialogs, loading, error, retry } =
    useDialogs(variant);

  return (
    <DialogList
      activeId={active}
      items={dialogs}
      loading={loading}
      error={error}
      onRetry={retry}
      onSelect={select}
    />
  );
}

function useDialogs(variant: Variant) {
  const [active, select] = useState('returns');
  const [retried, setRetried] = useState(false);
  const loading = variant === 'loading';
  const failed = variant === 'error' && !retried;
  const error = failed && 'Unable to load conversations.';
  const dialogs = failed || variant === 'empty' || loading ? [] : items;

  function retry() {
    setRetried(true);
  }

  return { active, select, dialogs, loading, error, retry };
}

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
