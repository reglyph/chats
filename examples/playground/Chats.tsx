import { useEffect, useRef, useState } from 'react';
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
} from '@reglyph/chats';
import { Icon } from './Icon';
import { conversations, type Contact, type Entry } from './chatsData';
import './chats.css';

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
  hidden: boolean;
  back: () => void;
  update: (patch: Partial<Contact>) => void;
  send: (draft: SendPayload) => void;
}

function Thread({ person, hidden, back, update, send }: ThreadProps) {
  const [draft, setDraft] = useState('');
  const typing =
    person.id === '0' &&
    person.messages[person.messages.length - 1]?.id === 'answer';
  return (
    <ChatContainer
      className="chat-detail"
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
            <Portrait person={person} />
          </>
        }
        subtitle={<span data-presence={person.status}>{person.status}</span>}
        actions={<Actions person={person} update={update} />}
      />
      <MessageList
        messages={person.messages}
        renderMessage={({ message, defaultNode }) => {
          const parts = (message as Entry).forwarded;
          return parts ? <Forwarded parts={parts} /> : defaultNode;
        }}
        renderMeta={({ message, defaultNode }) =>
          message.type === 'outgoing' ? (
            <>
              <MessageTime dateTime={message.createdAt} />
              <Receipt seen={message.delivery === 'seen'} />
            </>
          ) : (
            defaultNode
          )
        }
      />
      {typing && (
        <TypingIndicator>
          Danila is typing
          <span className="typing-dots" aria-hidden="true">
            ...
          </span>
        </TypingIndicator>
      )}
      <ChatInput
        withAttachments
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
    </ChatContainer>
  );
}

export default function Chats({ hidden }: { hidden: boolean }) {
  const [people, setPeople] = useState(conversations);
  const [active, setActive] = useState('0');
  const [opened, setOpened] = useState(['0']);
  const [query, setQuery] = useState('');
  const [showList, setShowList] = useState(true);
  const root = useRef<HTMLElement>(null);
  const [urls] = useState(() => new Set<string>());
  const formatTime = useDialogTime();
  useEffect(
    () => () => urls.forEach((url) => URL.revokeObjectURL(url)),
    [urls],
  );

  function update(id: string, patch: Partial<Contact>) {
    setPeople((prev) =>
      prev.map((person) =>
        person.id === id ? { ...person, ...patch } : person,
      ),
    );
  }
  function open(id: string) {
    setActive(id);
    if (!opened.includes(id)) setOpened([...opened, id]);
    update(id, { unreadCount: 0 });
    setShowList(false);
    requestAnimationFrame(() =>
      root.current
        ?.querySelector<HTMLButtonElement>(
          '.chat-detail:not([hidden]) .chats-back',
        )
        ?.focus({ preventScroll: true }),
    );
  }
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
      id: crypto.randomUUID(),
      createdAt,
      type: 'outgoing',
      text,
      attachments,
    };
    update(person.id, {
      updatedAt: createdAt,
      preview: text.trim() || attachments?.map((file) => file.name).join(', '),
      messages: [...person.messages, message],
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
    <section
      className="canvas chats-canvas"
      hidden={hidden}
      aria-label="Chats preview"
    >
      <ChatContainer
        ref={root}
        theme="light"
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
            renderCard={({ cardProps, item }) => {
              const person = item as Contact;
              const latest = person.messages[person.messages.length - 1];
              return (
                <DialogCard
                  {...cardProps}
                  receipt={
                    latest.type === 'outgoing' ? (
                      <Receipt seen={latest.delivery === 'seen'} />
                    ) : null
                  }
                  className={person.muted ? 'muted' : undefined}
                  avatar={<Portrait person={person} />}
                  status={
                    person.status === 'online' ? (
                      <span
                        className="online-dot"
                        role="img"
                        aria-label="Online"
                      />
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
            }}
          />
        </ChatSidebar>
        {opened.map((id) => {
          const person = people.find((item) => item.id === id)!;
          return (
            <Thread
              key={id}
              person={person}
              hidden={id !== active}
              back={back}
              update={(patch) => update(id, patch)}
              send={(draft) => send(person, draft)}
            />
          );
        })}
      </ChatContainer>
    </section>
  );
}
