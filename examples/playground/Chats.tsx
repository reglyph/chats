import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Avatar,
  ChatContainer,
  ChatHeader,
  ChatInput,
  ChatPopup,
  ChatSidebar,
  DialogCard,
  DialogList,
  MessageList,
  MessageTime,
  Search,
  TypingIndicator,
  createLocalAttachment,
  useDialogTime,
  type SendPayload,
  type DialogCardRenderProps,
} from '@reglyph/chats';
import { Icon } from './Icon';
import {
  files,
  messageHistory,
  readChats,
  type Contact,
  type Entry,
} from './chatsData';
import { Toolbar, type Appearance } from './Toolbar';
import type { FileName } from './editor/example';
import './chats.css';

const LiveEditor = lazy(() => import('./editor/LiveEditor'));

const switches = {
  avatars: 'Avatars',
  previews: 'Message previews',
  typing: 'Typing indicator',
  scrollbar: 'Scrollbar',
  attachments: 'Attachments',
  disabled: 'Disable input',
} as const;
type Config = Appearance & Record<keyof typeof switches, boolean>;
const defaults: Config = {
  theme: 'light',
  accent: 'pink',
  radius: 8,
  timestamps: true,
  receipts: true,
  avatars: true,
  previews: true,
  typing: true,
  scrollbar: true,
  attachments: true,
  disabled: false,
};

function Portrait({ person }: { person: Contact }) {
  const index = person.photo;
  return (
    <Avatar
      name={person.name}
      decorative
      className="portrait"
      fallback={
        index == null ? (
          person.name[0]
        ) : (
          <span
            className="portrait-photo"
            style={{
              backgroundPosition:
                (index % 3) * 50 + '% ' + Math.floor(index / 3) * 50 + '%',
            }}
          />
        )
      }
    />
  );
}

function Receipt({ seen }: { seen: boolean }) {
  return (
    <span
      className="chat-receipt"
      role="img"
      aria-label={seen ? 'Seen' : 'Saved locally'}
    >
      <Icon name={seen ? 'checks' : 'check'} />
    </span>
  );
}

function Forwarded({ parts }: { parts: NonNullable<Entry['forwarded']> }) {
  return (
    <div className="shared">
      <small>Forwarded {parts.length > 1 ? 'messages' : 'message'}</small>
      <div>
        {parts.map(({ name, lines }, i) => (
          <div className="shared-group" key={i}>
            <strong>{name}</strong>
            {lines.map((text, j) => (
              <div key={j}>{text}</div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Actions({
  person,
  update,
}: {
  person: Contact;
  update: (patch: Partial<Contact>) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement>();
  const apply = (patch: Partial<Contact>) => {
    update(patch);
    setAnchor(undefined);
    anchor?.focus({ preventScroll: true });
  };
  return (
    <>
      <button
        className="thread-options"
        type="button"
        aria-label="Conversation actions"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={(event) => setAnchor(anchor ? undefined : event.currentTarget)}
      >
        <Icon name="more" size={20} />
      </button>
      {anchor && (
        <ChatPopup
          anchor={anchor}
          dismiss={() => setAnchor(undefined)}
          aria-label="Conversation actions"
          className="thread-menu"
        >
          <button
            type="button"
            onClick={() => apply({ pinned: !person.pinned })}
          >
            <Icon name="pin" />
            {person.pinned ? 'Unpin chat' : 'Pin chat'}
          </button>
          <button type="button" onClick={() => apply({ muted: !person.muted })}>
            <Icon name="mute" />
            {person.muted ? 'Unmute chat' : 'Mute chat'}
          </button>
        </ChatPopup>
      )}
    </>
  );
}

interface ThreadProps {
  person: Contact;
  config: Config;
  hidden: boolean;
  back: () => void;
  update: (patch: Partial<Contact>) => void;
  send: (draft: SendPayload) => void;
}

function ThreadComposer({
  config,
  send,
  editor,
}: Pick<ThreadProps, 'config' | 'send'> & {
  editor: React.Ref<HTMLTextAreaElement>;
}) {
  const [draft, setDraft] = useState('');
  return (
    <ChatInput
      ref={editor}
      withAttachments={config.attachments}
      disabled={config.disabled}
      value={draft}
      onValueChange={setDraft}
      placeholder="Type something..."
      onSend={(payload) => {
        send(payload);
        setDraft('');
      }}
      renderSendButton={({ buttonProps, defaultNode }) =>
        buttonProps.disabled ? (
          <button {...buttonProps}>
            <Icon name="pencil" size={20} />
          </button>
        ) : (
          defaultNode
        )
      }
    />
  );
}

const ThreadHistory = memo(function ThreadHistory({
  messages,
  config,
}: {
  messages: Contact['messages'];
  config: Config;
}) {
  return (
    <MessageList
      messages={messages}
      renderMessage={({ message, defaultNode }) => {
        const parts = (message as Entry).forwarded;
        return parts ? <Forwarded parts={parts} /> : defaultNode;
      }}
      renderMeta={({ message, defaultNode }) => {
        if (message.type !== 'outgoing')
          return config.timestamps ? defaultNode : null;
        if (!config.timestamps && !config.receipts) return null;
        return (
          <>
            {config.timestamps && <MessageTime dateTime={message.createdAt} />}
            {config.receipts && <Receipt seen={message.delivery === 'seen'} />}
          </>
        );
      }}
    />
  );
});

function Thread({ person, config, hidden, back, update, send }: ThreadProps) {
  const editor = useRef<HTMLTextAreaElement>(null);
  return (
    <ChatContainer
      className="chat-detail"
      theme={config.theme}
      accent={config.accent}
      style={{ '--rg-radius-message': config.radius + 'px' }}
      aria-label={person.name}
      hidden={hidden}
    >
      <ChatHeader
        heading={
          <>
            {person.name}
            {person.muted && <Icon name="mute" />}
          </>
        }
        avatar={
          <>
            <button
              type="button"
              className="chats-back"
              aria-label="Back to chats"
              onClick={back}
            >
              <Icon name="back" size={22} />
            </button>
            {config.avatars && <Portrait person={person} />}
          </>
        }
        subtitle={<span data-presence={person.status}>{person.status}</span>}
        actions={<Actions person={person} update={update} />}
      />
      <button
        className="skip-history"
        type="button"
        disabled={config.disabled}
        onClick={() => editor.current?.focus()}
      >
        Skip to message input
      </button>
      <ThreadHistory messages={person.messages} config={config} />
      {config.typing && person.typing && (
        <TypingIndicator>
          {person.name.split(' ')[0]} is typing
          <span className="typing-dots" aria-hidden="true">
            ...
          </span>
        </TypingIndicator>
      )}
      <ThreadComposer config={config} send={send} editor={editor} />
    </ChatContainer>
  );
}

export default function Chats({ hidden }: { hidden: boolean }) {
  const [config, setConfig] = useState(defaults);
  const [now] = useState(Date.now);
  const [people, setPeople] = useState(() =>
    readChats(files['chats.json'], now),
  );
  const [selected, setSelected] = useState(people[0].id);
  const [opened, setOpened] = useState<string[]>([]);
  const active = people.some((person) => person.id === selected)
    ? selected
    : people[0].id;
  const [query, setQuery] = useState('');
  const [showList, setShowList] = useState(true);
  const root = useRef<HTMLElement>(null);
  const [urls] = useState(() => new Set<string>());
  const formatTime = useDialogTime();
  useEffect(
    () => () => urls.forEach((url) => URL.revokeObjectURL(url)),
    [urls],
  );

  const apply = useCallback(
    (_: FileName, source: string) => {
      const next = readChats(source, now);
      setPeople((previous) =>
        next.map((person) => {
          const current = previous.find((p) => p.id === person.id);
          const local = current?.messages.filter((m) =>
            m.id.startsWith('local-'),
          );
          return local?.length
            ? {
                ...person,
                typing: false,
                unreadCount: 0,
                ...messageHistory([...person.messages, ...local]),
              }
            : person;
        }),
      );
    },
    [now],
  );

  const update = useCallback((id: string, patch: Partial<Contact>) => {
    setPeople((prev) =>
      prev.map((person) =>
        person.id === id ? { ...person, ...patch } : person,
      ),
    );
  }, []);
  const open = useCallback(
    (id: string) => {
      setSelected(id);
      setOpened((current) =>
        current.includes(active) ? current : [...current, active],
      );
      update(id, { unreadCount: 0 });
      setShowList(false);
      requestAnimationFrame(() =>
        root.current
          ?.querySelector<HTMLButtonElement>(
            '.chat-detail:not([hidden]) .chats-back',
          )
          ?.focus({ preventScroll: true }),
      );
    },
    [active, update],
  );
  const renderCard = useCallback(
    ({ cardProps, item }: DialogCardRenderProps) => {
      const person = item as Contact;
      const latest = person.messages[person.messages.length - 1];
      return (
        <DialogCard
          {...cardProps}
          item={{
            ...item,
            updatedAt: config.timestamps ? item.updatedAt : undefined,
            preview: config.previews ? item.preview : undefined,
          }}
          receipt={
            config.receipts && latest?.type === 'outgoing' ? (
              <Receipt seen={latest.delivery === 'seen'} />
            ) : null
          }
          className={person.muted ? 'muted' : undefined}
          avatar={config.avatars ? <Portrait person={person} /> : null}
          status={
            person.status === 'online' ? (
              <span className="online-dot" role="img" aria-label="Online" />
            ) : null
          }
          badge={
            person.pinned || person.muted ? (
              <>
                {person.pinned && (
                  <span role="img" aria-label="Pinned">
                    <Icon name="pin" />
                  </span>
                )}
                {person.muted && (
                  <span role="img" aria-label="Muted">
                    <Icon name="mute" />
                  </span>
                )}
              </>
            ) : null
          }
        />
      );
    },
    [config],
  );
  function back() {
    setShowList(true);
    requestAnimationFrame(() => {
      const current = root.current?.querySelector<HTMLElement>(
        '[aria-current=true]',
      );
      (current ?? root.current?.querySelector('input'))?.focus({
        preventScroll: true,
      });
    });
  }
  function send(person: Contact, { text, files }: SendPayload) {
    const attachments = files?.map(createLocalAttachment);
    attachments?.forEach((file) => urls.add(file.url));
    const createdAt = new Date().toISOString();
    const message: Entry = {
      id: 'local-' + crypto.randomUUID(),
      createdAt,
      type: 'outgoing',
      text,
      attachments,
    };
    update(person.id, {
      typing: false,
      unreadCount: 0,
      ...messageHistory([...person.messages, message]),
    });
  }
  const term = query.trim().toLowerCase();
  const matches = people
    .filter((p) =>
      [p.title, p.name, p.preview].some((text) =>
        text?.toLowerCase().includes(term),
      ),
    )
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''),
    );

  return (
    <section className="demo chats-demo" hidden={hidden} aria-label="Chats">
      <div
        className="canvas chats-canvas"
        role="region"
        aria-label="Chats preview"
      >
        <ChatContainer
          ref={root}
          theme={config.theme}
          accent={config.accent}
          withScrollbar={config.scrollbar}
          className="messenger"
          data-pane={showList ? 'list' : 'chat'}
        >
          <ChatSidebar>
            <Search value={query} onValueChange={setQuery} />
            <DialogList
              items={matches}
              activeId={active}
              onSelect={open}
              filtered={!!term}
              formatTime={formatTime}
              renderCard={renderCard}
            />
          </ChatSidebar>
          {people.map((person) => {
            const { id } = person;
            if (id !== active && !opened.includes(id)) return null;
            return (
              <Thread
                key={id}
                person={person}
                config={config}
                hidden={id !== active}
                back={back}
                update={(patch) => update(id, patch)}
                send={(draft) => send(person, draft)}
              />
            );
          })}
        </ChatContainer>
      </div>
      <Suspense fallback={<div className="live-editor">Loading editor…</div>}>
        <LiveEditor files={files} apply={apply} />
      </Suspense>
      <Toolbar
        appearance={config}
        onChange={(appearance) => setConfig({ ...config, ...appearance })}
        onReset={() => setConfig(defaults)}
      >
        {(Object.keys(switches) as (keyof typeof switches)[]).map((key) => (
          <label
            key={key}
            title={
              key === 'attachments'
                ? 'Turning attachments off clears unsent files in this inbox.'
                : undefined
            }
          >
            {switches[key]}
            <input
              type="checkbox"
              role="switch"
              checked={config[key]}
              onChange={() => setConfig({ ...config, [key]: !config[key] })}
            />
          </label>
        ))}
      </Toolbar>
    </section>
  );
}
