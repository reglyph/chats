import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Avatar,
  AvatarGroup,
  ChatContainer,
  ChatHeader,
  ChatInput,
  ChatSidebar,
  DialogList,
  Image,
  MessageList,
  Search,
  SupportWidget,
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

function Chat({
  heading,
  theme,
}: {
  heading: string;
  theme: 'light' | 'dark';
}) {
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
  const byId = new Map(messages.map((row) => [row.id, row]));

  return (
    <ChatContainer
      aria-label={heading}
      theme={theme}
      style={custom ? { '--rg-accent': '#6748b8' } : undefined}
    >
      {custom ? (
        <header>
          <h2>{heading}</h2>
          <button type="button" onClick={() => setMessages([])}>
            Clear history
          </button>
        </header>
      ) : (
        <ChatHeader heading={heading} />
      )}
      <MessageList
        messages={messages}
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
        sendLabel={custom ? 'Submit' : undefined}
        renderSendButton={
          custom
            ? ({ buttonProps }) => <button {...buttonProps}>Submit</button>
            : undefined
        }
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

const dialogs = [
  { id: 'orders', title: 'Orders', unreadCount: 0, theme: 'light' },
  { id: 'billing', title: 'Billing', unreadCount: 1, theme: 'dark' },
] as const;

function Inbox() {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState('orders');
  const matches = dialogs.filter(({ title }) =>
    title.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div
      style={{ display: 'grid', gridTemplateColumns: '240px 1fr', height: 420 }}
    >
      <ChatSidebar>
        <Search value={query} onValueChange={setQuery} />
        <DialogList
          items={matches}
          filtered={!!query}
          activeId={active}
          onSelect={setActive}
        />
      </ChatSidebar>
      {dialogs.map(({ id, title, theme }) => (
        <div key={id} hidden={active !== id} style={{ minHeight: 0 }}>
          <Chat heading={title} theme={theme} />
        </div>
      ))}
    </div>
  );
}

function Support() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      type: 'incoming',
      text: 'Welcome!',
      createdAt: '2026-01-02T03:04:00Z',
    },
    {
      id: 'question',
      type: 'incoming',
      text: 'Do you need help with your order?',
      createdAt: '2026-01-02T03:05:00Z',
    },
  ]);
  const [unread, setUnread] = useState(messages.length);
  return (
    <SupportWidget
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setUnread(0);
      }}
      unreadCount={unread}
      accent="red"
    >
      <ChatContainer>
        <ChatHeader
          heading="Customer support"
          avatar={
            <AvatarGroup limit={2}>
              <Avatar name="Sam" />
              <Avatar name="Jo" />
              <Avatar name="Kim" />
            </AvatarGroup>
          }
        />
        <MessageList messages={messages} />
        <ChatInput
          value={draft}
          onValueChange={setDraft}
          onSend={({ text }) => {
            setMessages((rows) => [
              ...rows,
              {
                id: String(rows.length),
                type: 'outgoing',
                text,
                createdAt: new Date().toISOString(),
              },
            ]);
            setDraft('');
          }}
        />
      </ChatContainer>
    </SupportWidget>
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
      <label>
        Order reference <input />
      </label>
      <Inbox />
      <Support />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Consumer />);
