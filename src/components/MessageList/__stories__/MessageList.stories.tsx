import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { expect, waitFor } from 'storybook/test';
import { ChatContainer } from '../../ChatContainer/index.js';
import { TypingIndicator } from '../../TypingIndicator/index.js';
import {
  MessageList,
  type ChatMessage,
  type MessageRenderProps,
} from '../index.js';

const meta = {
  title: 'Components/MessageList',
  component: MessageList,
  args: {
    messages: [
      {
        id: '1',
        type: 'system',
        createdAt: '2026-01-03T08:00:00Z',
        text: 'Today',
      },
      {
        id: '2',
        type: 'incoming',
        createdAt: '2026-01-03T08:25:00Z',
        text: 'Which order?',
        author: { id: '12', name: 'Alex' },
      },
      {
        id: '3',
        type: 'outgoing',
        createdAt: '2026-01-03T08:26:00Z',
        text: 'Order 42',
      },
    ],
    style: { maxWidth: 360 },
  },
} satisfies Meta<typeof MessageList>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { messages: [], loading: true } };
export const Empty: Story = {
  args: { messages: [], labels: { empty: 'Start a conversation' } },
};

function HistoryExample() {
  const { messages, failed, hasOlder, loadOlder, retry } = useOrderHistory();

  return (
    <ChatContainer
      theme="dark"
      aria-label="Orders"
      height={420}
      style={{ maxWidth: 380 }}
    >
      <MessageList
        formatDay={formatDay}
        messages={messages}
        hasOlder={hasOlder}
        olderError="History unavailable."
        onLoadOlder={loadOlder}
        onRetry={retry}
      />
      <TypingIndicator>{!failed && 'Alex is typing…'}</TypingIndicator>
    </ChatContainer>
  );
}

function formatDay(iso: string) {
  return iso.slice(0, 10);
}

function useOrderHistory() {
  const [failed, setFailed] = useState(true);
  const [older, setOlder] = useState(false);
  const messages: ChatMessage[] = [
    ...(older ? [meta.args.messages[1]] : []),
    {
      ...meta.args.messages[2],
      type: 'outgoing',
      delivery: failed ? 'failed' : 'sent',
    },
  ];

  function loadOlder() {
    setOlder(true);
  }

  function retry() {
    setFailed(false);
  }

  return { messages, failed, hasOlder: !older, loadOlder, retry };
}

export const Recovery: Story = { render: () => <HistoryExample /> };

function UnconfirmedExample() {
  const [confirmed, setConfirmed] = useState(false);
  const messages: ChatMessage[] = [
    {
      ...meta.args.messages[2],
      type: 'outgoing',
      delivery: confirmed ? 'sent' : 'unknown',
      retryable: false,
      replyTo: { state: 'unavailable', id: 'deleted' },
    },
  ];

  function checkHistory() {
    setConfirmed(true);
  }

  return (
    <MessageList
      aria-label="Order updates"
      style={{ maxWidth: 320 }}
      messages={messages}
      onCheckHistory={checkHistory}
    />
  );
}

export const UnconfirmedReply: Story = {
  render: () => <UnconfirmedExample />,
  play: async ({ canvas, userEvent }) => {
    await canvas.findByText('Original message unavailable');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Check history' }),
    );
    await canvas.findByText('Sent');
  },
};

const image = {
  id: 'preview',
  kind: 'image',
  name: 'overlook.svg',
  size: 298,
  alt: 'Sun over two mountain peaks',
  url: new URL(
    '../../Image/__stories__/landscape.svg?no-inline',
    import.meta.url,
  ).pathname,
} as const;
const file = {
  id: 'route',
  kind: 'file',
  name: 'south-entrance-to-the-first-mountain-overlook-trailhead-directions.txt',
  size: 123,
  url: new URL('./route.txt?no-inline', import.meta.url).pathname,
} as const;

export const Attachments: Story = {
  args: {
    'aria-label': 'Trail directions',
    'style': { maxWidth: 320 },
    'messages': [
      {
        ...meta.args.messages[1],
        text: 'Meet at the overlook?',
        attachment: image,
      },
      { ...meta.args.messages[2], text: '', attachment: file },
    ],
  },
  play: async ({ canvas }) => {
    // The preview loads lazily and the row can remount while history settles.
    await waitFor(() => {
      const preview = canvas.getByRole('img', { name: image.alt });

      return expect((preview as HTMLImageElement).naturalWidth).toBeGreaterThan(
        0,
      );
    });
  },
};

export const UnavailableFiles: Story = {
  args: {
    'aria-label': 'File recovery',
    'messages': [
      {
        ...meta.args.messages[1],
        text: 'Here are the directions.',
        attachment: { ...file, url: undefined },
      },
      {
        ...meta.args.messages[2],
        text: 'The preview is missing.',
        attachment: { ...image, url: file.url },
      },
    ],
  },
  play: async ({ canvas }) => {
    await canvas.findByText('Image preview unavailable', {}, { timeout: 5000 });
  },
};

const incoming = meta.args.messages[1];
const replies: ChatMessage[] = [
  incoming,
  {
    ...meta.args.messages[2],
    type: 'outgoing',
    replyTo: {
      state: 'available',
      id: incoming.id,
      author: 'Alex',
      excerpt: incoming.text,
    },
    delivery: 'sent',
  },
  {
    ...incoming,
    id: '4',
    text: 'Thanks for letting me know.',
    replyTo: { state: 'unavailable', id: 'older' },
  },
];

function RepliesExample() {
  const log = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState('');

  function openQuote(id: string) {
    const row = `[data-message-id="${CSS.escape(id)}"]`;

    log.current?.querySelector<HTMLElement>(row)?.focus();
  }

  return (
    <div style={{ maxWidth: 360 }}>
      <MessageList
        ref={log}
        aria-label="Orders"
        messages={replies}
        onOpenQuote={openQuote}
        onReply={setSelected}
      />
      <div role="status">{selected && `Replying to message #${selected}`}</div>
    </div>
  );
}

export const Replies: Story = { render: () => <RepliesExample /> };

function renderBody({ message, defaultNode }: MessageRenderProps) {
  if (message.id !== '3') return defaultNode;

  return <strong>Order #42 · Headphones</strong>;
}

function renderMeta({ message, defaultNode }: MessageRenderProps) {
  return (
    <>
      {defaultNode}
      {message.type === 'outgoing' && 'Seen'}
    </>
  );
}

export const CustomBody: Story = {
  args: { renderBody, renderMeta },
};

export const RightToLeft: Story = {
  args: {
    'dir': 'rtl',
    'aria-label': 'Conversation',
    'messages': [
      {
        id: '4',
        type: 'incoming',
        createdAt: '2026-01-03T08:25:00Z',
        text: 'Where is order ABC-42?',
      },
      {
        id: '5',
        type: 'outgoing',
        createdAt: '2026-01-03T08:26:00Z',
        text: '🚚 On its way',
      },
    ],
  },
};
