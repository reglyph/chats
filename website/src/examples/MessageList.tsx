import { useState } from 'react';
import { MessageList, type Attachment, type ChatMessage } from '@reglyph/chats';

type Variant = 'history' | 'attachment' | 'loading' | 'empty';

export default function History({
  variant = 'history',
}: {
  variant?: Variant;
}) {
  const { messages, loading, hasOlder, loadOlder, retry } = useHistory(variant);

  return (
    <MessageList
      aria-label="Order history"
      messages={messages}
      loading={loading}
      hasOlder={hasOlder}
      onLoadOlder={loadOlder}
      onRetry={retry}
      labels={{ empty: 'Start a conversation' }}
    />
  );
}

function useHistory(variant: Variant) {
  const [olderLoaded, setOlderLoaded] = useState(false);
  const [failed, setFailed] = useState(true);
  const loading = variant === 'loading';
  const hasOlder = variant === 'history' && !olderLoaded;
  const messages =
    loading || variant === 'empty'
      ? []
      : orderHistory(variant, failed).slice(olderLoaded ? 0 : 1);

  function loadOlder() {
    setOlderLoaded(true);
  }

  function retry() {
    setFailed(false);
  }

  return { messages, loading, hasOlder, loadOlder, retry };
}

function orderHistory(variant: Variant, failed: boolean): ChatMessage[] {
  return [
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
      ...(variant === 'attachment' && { attachment: landscape }),
    },
  ];
}

const author = { id: '12', name: 'Alex' };
const landscape: Attachment = {
  id: 'file-42',
  kind: 'image',
  name: 'landscape.svg',
  size: 307,
  // Serve the sample SVG from public/demos or use your own image.
  url: '/demos/landscape.svg',
  alt: 'Sun over mountain peaks',
};
