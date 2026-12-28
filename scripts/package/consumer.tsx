import {
  type ComponentProps,
  type ForwardRefExoticComponent,
  type RefAttributes,
  StrictMode,
  useEffect,
  useRef,
  useState,
} from 'react';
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
  type Attachment,
  type ChatMessage,
  type ChatInputProps,
  type DraftAttachment,
  type ImageProps,
  type MessageListProps,
  type MessageRenderProps,
  type SendButtonRenderProps,
  type SendPayload,
  type Quote,
} from '@reglyph/chats';
import '@reglyph/chats/styles.css';

if (window.ReglyphChats) throw new Error('Unexpected script initialization');

// Compile the public contract from the package on both supported React majors.
interface LabeledInput extends ChatInputProps {
  label: string;
}

function ignore() {
  // This compile-only fixture checks the controlled input contract.
}

export function InputWrapper({
  label,
  ...props
}: Omit<LabeledInput, 'onSend'>) {
  return <ChatInput {...props} aria-label={label} onSend={ignore} />;
}

function typeChecks(props: MessageListProps) {
  props.onReply?.('row');
  const onSend = async () => ({ id: 'server' });
  const preventReply: MessageListProps['onBeforeReply'] = (_, event) => {
    event.preventDefault();
  };
  const Forwarded: ForwardRefExoticComponent<
    ChatInputProps & RefAttributes<HTMLTextAreaElement>
  > = ChatInput;

  <Forwarded onSend={onSend} />;
  <ChatInput onSend={onSend} />;
  <ChatInput value="Initial" onChange={ignore} onSend={onSend} />;
  <ChatInput value="Static" readOnly onSend={onSend} />;
  // @ts-expect-error Use defaultValue for an editable initial draft.
  <ChatInput value="Frozen" onSend={onSend} />;
  const Wrapper = (input: ComponentProps<typeof ChatInput>) => (
    <ChatInput {...input} />
  );

  <Wrapper onSend={onSend} defaultValue="Hello" />;
  <Wrapper onSend={onSend} value="Hello" onValueChange={ignore} />;
  // @ts-expect-error Inferred wrapper props require a writer too.
  <Wrapper value="Frozen" onSend={onSend} />;
  // @ts-expect-error Catch misspelled handlers in JSX.
  <ChatInput onValueChagne={ignore} onSend={onSend} />;
  // @ts-expect-error A textarea takes its initial content through defaultValue.
  <ChatInput onSend={onSend}>Ignored</ChatInput>;

  return <MessageList {...props} onBeforeReply={preventReply} />;
}

void typeChecks;

const imageProps: ImageProps = {
  alt: 'Support',
  src: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
  variant: 'circle',
};

// A local stand-in for an application upload. Only the result type comes from the UI.
async function uploadReceipt(
  file: File,
  signal: AbortSignal,
): Promise<Attachment> {
  if (
    !filePolicy.accept.includes(file.type) ||
    file.size > filePolicy.maxBytes ||
    !(await file.text()).trim()
  )
    throw new Error('Choose a nonempty text receipt up to 1 KiB.');

  signal.throwIfAborted();

  return { id: 'ticket', kind: 'file', name: file.name, size: file.size };
}

function Chat({
  heading,
  theme,
}: {
  heading: string;
  theme: 'light' | 'dark';
}) {
  const custom = theme === 'light';
  const chat = useOrderChat();
  const byId = new Map(chat.messages.map((row) => [row.id, row]));
  const style = custom ? { '--rg-accent': '#6748b8' } : undefined;
  const onReply = custom ? chat.selectReply : undefined;
  const onFileSelect = custom ? chat.selectFile : undefined;
  const sendLabel = custom ? 'Submit' : undefined;
  const sendButton = custom ? renderSendButton : undefined;

  function renderBody({ message, defaultNode }: MessageRenderProps) {
    if (!byId.has(message.id)) throw new Error('Rendered a deleted row');
    if (!custom || message.id !== 'order') return defaultNode;

    return <strong>Order #42</strong>;
  }

  return (
    <ChatContainer aria-label={heading} theme={theme} style={style}>
      {custom ? (
        <header>
          <h2>{heading}</h2>
          <button type="button" onClick={chat.clearHistory}>
            Clear history
          </button>
        </header>
      ) : (
        <ChatHeader heading={heading} />
      )}
      <MessageList
        messages={chat.messages}
        onReply={onReply}
        canReply={canReply}
        renderAttachment={renderAttachment}
        renderBody={renderBody}
      />
      <ChatInput
        sendLabel={sendLabel}
        renderSendButton={sendButton}
        value={chat.value}
        replyTo={chat.replyTo}
        onClearReply={chat.clearReply}
        attachment={chat.attachment}
        filePolicy={filePolicy}
        onFileSelect={onFileSelect}
        onRemoveAttachment={chat.removeFile}
        onValueChange={chat.setValue}
        onSend={chat.sendMessage}
      />
    </ChatContainer>
  );
}

function canReply(message: ChatMessage) {
  return message.id === 'order';
}

function renderAttachment({
  attachment,
}: MessageRenderProps & { attachment: Attachment }) {
  return <strong>{attachment.name}</strong>;
}

function renderSendButton({ buttonProps }: SendButtonRenderProps) {
  return <button {...buttonProps}>Submit</button>;
}

const filePolicy = { accept: ['text/plain'], maxBytes: 1024 };

function useReceipt() {
  const [attachment, setAttachment] = useState<DraftAttachment>();
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);

  async function selectFile(file: File) {
    pending.current?.abort();
    const request = new AbortController();

    pending.current = request;
    setAttachment({ state: 'uploading', name: file.name });

    try {
      const uploaded = await uploadReceipt(file, request.signal);

      if (!request.signal.aborted)
        setAttachment({ state: 'ready', file: uploaded });
    } catch {
      if (!request.signal.aborted)
        setAttachment({
          state: 'failed',
          name: file.name,
          error: 'Choose a nonempty text receipt up to 1 KiB.',
          retryable: false,
        });
    }
  }

  function removeFile() {
    pending.current?.abort();
    setAttachment(undefined);
  }

  return { attachment, selectFile, removeFile };
}

const orderHistory: ChatMessage[] = [
  {
    id: 'order',
    type: 'outgoing',
    delivery: 'delivered',
    text: 'Order confirmed',
    createdAt: '2026-01-02T03:04:00.000Z',
  },
];

function useOrderChat() {
  const [messages, setMessages] =
    useState<readonly ChatMessage[]>(orderHistory);
  const [value, setValue] = useState('');
  const [replyTo, setReplyTo] = useState<Quote>();
  const { attachment, selectFile, removeFile } = useReceipt();

  function selectReply(key: string) {
    if (key !== 'order') return;

    setReplyTo({
      id: 'server-42',
      state: 'available',
      author: 'Alex',
      excerpt: 'Order #42',
    });
  }

  function clearReply() {
    setReplyTo(undefined);
  }

  function clearHistory() {
    setMessages([]);
  }

  function sendMessage({ text, attachmentId, replyToId }: SendPayload) {
    const file =
      attachmentId === 'ticket' && attachment?.state === 'ready'
        ? attachment.file
        : undefined;
    const message: ChatMessage = {
      id: String(messages.length),
      type: 'outgoing',
      text,
      replyTo: replyToId === 'server-42' ? replyTo : undefined,
      attachment: file,
      createdAt: '2026-01-02T03:05:00Z',
    };

    setMessages((current) => [...current, message]);
    setValue('');
    clearReply();
    removeFile();
  }

  return {
    messages,
    clearHistory,
    value,
    setValue,
    replyTo,
    clearReply,
    selectReply,
    attachment,
    selectFile,
    removeFile,
    sendMessage,
  };
}

const dialogs = [
  { id: 'orders', title: 'Orders', unreadCount: 0, theme: 'light' },
  { id: 'billing', title: 'Billing', unreadCount: 1, theme: 'dark' },
] as const;

function Inbox() {
  const { query, setQuery, active, setActive, matches } = useDialogs();

  function renderDialog({ id, title, theme }: (typeof dialogs)[number]) {
    return (
      <div key={id} hidden={active !== id} style={{ minHeight: 0 }}>
        <Chat heading={title} theme={theme} />
      </div>
    );
  }

  const conversations = dialogs.map(renderDialog);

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
      {conversations}
    </div>
  );
}

function useDialogs() {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState('orders');
  const matches = dialogs.filter(({ title }) =>
    title.toLowerCase().includes(query.toLowerCase()),
  );

  return { query, setQuery, active, setActive, matches };
}

function Support() {
  const { open, changeOpen, unread, draft, setDraft, messages, sendMessage } =
    useSupportChat();

  return (
    <SupportWidget
      open={open}
      onOpenChange={changeOpen}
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
          onSend={sendMessage}
        />
      </ChatContainer>
    </SupportWidget>
  );
}

function useSupportChat() {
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

  function changeOpen(next: boolean) {
    setOpen(next);

    if (next) setUnread(0);
  }

  function sendMessage({ text, replyToId }: SendPayload) {
    const original = messages.find((row) => row.id === replyToId);
    const message: ChatMessage = {
      id: String(messages.length),
      type: 'outgoing',
      text,
      createdAt: new Date().toISOString(),
      replyTo: original && {
        id: original.id,
        state: 'available',
        author: original.type === 'outgoing' ? 'You' : 'Support',
        excerpt: original.text,
      },
    };

    setMessages((current) => [...current, message]);
    setDraft('');
  }

  return { open, changeOpen, unread, draft, setDraft, messages, sendMessage };
}

export function Consumer() {
  const [visible, setVisible] = useState(true);

  function toggleImage() {
    setVisible(!visible);
  }

  return (
    <>
      <button type="button" onClick={toggleImage}>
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Consumer />
  </StrictMode>,
);
