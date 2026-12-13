import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  Image,
  MessageList,
  type ChatMessage,
  type DraftAttachment,
  type ImageProps,
  type Quote,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

const imageProps: ImageProps = {
  alt: 'Support',
  src: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
  variant: 'circle',
};

function Chat({ theme }: { theme: 'light' | 'dark' }) {
  const [value, setValue] = useState('');
  const [attachment, setAttachment] = useState<DraftAttachment>();
  const [replyTo, setReplyTo] = useState<Quote>();
  const [messages, setMessages] = useState<readonly ChatMessage[]>([
    {
      id: 'order',
      type: 'outgoing',
      delivery: 'delivered',
      text: 'Order confirmed',
      createdAt: '2026-01-02T03:04:00.000Z',
    },
  ]);
  const custom = theme === 'light';
  const heading = custom ? 'Orders' : 'Billing';
  const byId = new Map(messages.map((row) => [row.id, row]));

  return (
    <ChatContainer
      aria-label={heading}
      theme={theme}
      style={custom ? { '--rg-accent': '#6748b8' } : undefined}
    >
      <ChatHeader
        heading={heading}
        actions={
          <button type="button" onClick={() => setMessages([])}>
            Clear history
          </button>
        }
      />
      <MessageList
        messages={messages}
        aria-label="Conversation"
        onReply={
          custom
            ? (key) => {
                if (key === 'order')
                  setReplyTo({
                    id: 'server-42',
                    state: 'available',
                    author: 'Alex',
                    excerpt: 'Order #42',
                  });
              }
            : undefined
        }
        canReply={(message) => message.id === 'order'}
        renderAttachment={({ attachment }) => (
          <strong>{attachment.name}</strong>
        )}
        renderBody={({ message, defaultNode }) => {
          if (!byId.has(message.id)) throw new Error('Rendered a deleted row');
          return custom && message.id === 'order' ? (
            <strong>Order #42</strong>
          ) : (
            defaultNode
          );
        }}
      />
      <ChatInput
        aria-label="Draft"
        sendLabel="Submit"
        value={value}
        replyTo={replyTo}
        onClearReply={() => setReplyTo(undefined)}
        attachment={attachment}
        filePolicy={{ accept: ['text/plain'], maxBytes: 1024 }}
        onFileSelect={
          custom
            ? (file) =>
                setAttachment({
                  state: 'ready',
                  file: {
                    id: 'ticket',
                    kind: 'file',
                    name: file.name,
                    size: file.size,
                  },
                })
            : undefined
        }
        onRemoveAttachment={() => setAttachment(undefined)}
        onValueChange={setValue}
        onSend={({ text, attachmentId, replyToId }) => {
          setMessages((previous) => [
            ...previous,
            {
              id: String(previous.length),
              type: 'outgoing',
              text,
              replyTo: replyToId === 'server-42' ? replyTo : undefined,
              attachment:
                attachmentId === 'ticket' && attachment?.state === 'ready'
                  ? attachment.file
                  : undefined,
              createdAt: '2026-01-02T03:05:00Z',
            },
          ]);
          setValue('');
          setReplyTo(undefined);
          setAttachment(undefined);
        }}
      />
    </ChatContainer>
  );
}

export function Consumer() {
  const [visible, setVisible] = useState(true);

  return (
    <>
      <button type="button" onClick={() => setVisible(!visible)}>
        Toggle image
      </button>
      {visible && <Image {...imageProps} />}
      <Chat theme="light" />
      <Chat theme="dark" />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Consumer />);
