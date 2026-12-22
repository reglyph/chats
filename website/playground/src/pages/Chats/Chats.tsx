import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChatContainer,
  ChatSidebar,
  DialogCard,
  DialogList,
  Search,
  createLocalAttachment,
  useDialogTime,
  type SendPayload,
  type DialogCardRenderProps,
} from '@reglyph/chats';
import { Icon } from '../../components/Icon/Icon';
import { tabToSearch } from '../../utils/inboxKeys';
import {
  files,
  messageHistory,
  readChats,
  type Contact,
  type Entry,
} from './data/chatsData';
import { Workspace } from '../../components/Workspace/Workspace';
import type { FileName } from '../../features/editor/hooks/useExample';
import { parseChats } from '../../features/editor/lib/parseChats';
import './chats.css';
import { defaults, switches } from './config/appearance';
import { Portrait } from './components/Portrait/Portrait';
import { Receipt } from './components/Receipt/Receipt';
import { Thread } from './components/Thread/Thread';

export default function Chats({ hidden }: { hidden: boolean }) {
  const [config, setConfig] = useState(defaults);
  const [layout, setLayout] = useState(() => parseChats(files['Chats.jsx']));
  const [now] = useState(Date.now);
  const [people, setPeople] = useState(() =>
    readChats(files['chats.json'], now),
  );
  const [selected, setSelected] = useState(people[0].id);
  const [opened, setOpened] = useState<string[]>([]);
  const index = Math.max(
    0,
    people.findIndex((person) => person.id === selected),
  );
  const active = people[index].id;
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
    (file: FileName, source: string) => {
      if (file === 'Chats.jsx') {
        setLayout(parseChats(source));
        return;
      }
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
    },
    [active, update],
  );
  useEffect(() => {
    if (!showList) {
      root.current
        ?.querySelector<HTMLButtonElement>(
          '.chat-detail:not([hidden]) .chats-back',
        )
        ?.focus({ preventScroll: true });
    }
  }, [showList, selected]);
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
      root.current
        ?.querySelector<HTMLInputElement>('input[type=search]')
        ?.focus({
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

  const container = layout.container({
    theme: config.theme,
    accent: config.accent,
    scrollbar: config.scrollbar,
    radius: config.radius + 'px',
  });
  const threadConfig =
    container.theme === config.theme && container.accent === config.accent
      ? config
      : {
          ...config,
          theme: container.theme ?? 'light',
          accent: container.accent ?? config.accent,
        };

  return (
    <Workspace
      className="chats-demo"
      hidden={hidden}
      title="Chats"
      files={files}
      apply={apply}
      contact={{ id: active, index, name: people[index].name }}
      appearance={config}
      onChange={(appearance) => setConfig({ ...config, ...appearance })}
      onReset={() => setConfig(defaults)}
      extraSwitches={(Object.keys(switches) as (keyof typeof switches)[]).map(
        (key) => (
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
        ),
      )}
    >
      <div
        className="canvas chats-canvas"
        role="region"
        aria-label="Chats preview"
      >
        <ChatContainer
          {...container}
          ref={root}
          className="messenger"
          onKeyDown={tabToSearch}
          data-pane={showList ? 'list' : 'chat'}
        >
          <ChatSidebar {...layout.sidebar({})}>
            <Search
              aria-description="Use the arrow keys to browse conversations, Enter to open and Escape to return to search."
              {...layout.search({ query, setQuery })}
            />
            <DialogList
              {...layout.dialogs({
                matches,
                active,
                open,
                filtered: !!term,
                formatTime,
                renderCard,
              })}
            />
          </ChatSidebar>
          {people.map((person) => {
            const { id } = person;
            if (id !== active && !opened.includes(id)) return null;
            return (
              <Thread
                key={id}
                person={person}
                config={threadConfig}
                layout={layout}
                hidden={id !== active}
                back={back}
                update={(patch) => update(id, patch)}
                send={(draft) => send(person, draft)}
              />
            );
          })}
        </ChatContainer>
      </div>
    </Workspace>
  );
}
