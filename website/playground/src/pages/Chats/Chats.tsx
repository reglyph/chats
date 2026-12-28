import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import {
  ChatContainer,
  ChatSidebar,
  DialogCard,
  DialogList,
  Search,
  useDialogTime,
  type SendPayload,
  type DialogCardRenderProps,
} from '@reglyph/chats';
import { useLocalMessage } from '../../data/localMessage';
import { Icon } from '../../components/Icon/Icon';
import {
  files,
  messageHistory,
  readChats,
  type Contact,
} from './data/chatsData';
import { Workspace } from '../../components/Workspace/Workspace';
import type { Appearance } from '../../components/Toolbar/Toolbar';
import type { FileName } from '../../features/editor/hooks/useExample';
import { parseChats } from '../../features/editor/lib/parseChats';
import './chats.css';
import { defaults, switches, type Config } from './config/appearance';
import { Portrait } from './components/Portrait/Portrait';
import { Receipt } from './components/Receipt/Receipt';
import { Thread } from './components/Thread/Thread';

export default function Chats({ hidden }: { hidden: boolean }) {
  const { config, changeAppearance, reset, toggleSetting } = useChatSettings();
  const { people, layout, apply, update, send } = useContacts();
  const {
    active,
    index,
    open,
    back,
    opened,
    showList,
    inbox,
    focusRequested,
    clearFocus,
  } = useInboxNavigation(people, update, config.autoFocus);
  const { query, setQuery, matches, filtered } = useContactSearch(people);
  const formatTime = useDialogTime();
  const renderCard = useContactCard(config);
  const contact = { id: active, index, name: people[index].name };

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

  const sidebar = layout.sidebar({});
  const search = layout.search({ query, setQuery });
  const dialogs = layout.dialogs({
    matches,
    active,
    open,
    filtered,
    formatTime,
    renderCard,
  });

  function renderThread(person: Contact) {
    const { id } = person;
    if (id !== active && !opened.includes(id)) return null;

    function updateContact(patch: Partial<Contact>) {
      update(id, patch);
    }

    function sendMessage(draft: SendPayload) {
      send(person, draft);
    }

    return (
      <Thread
        key={id}
        person={person}
        config={threadConfig}
        layout={layout}
        hidden={id !== active}
        autoFocus={focusRequested && id === active}
        back={back}
        update={updateContact}
        send={sendMessage}
      />
    );
  }

  const threads = people.map(renderThread);

  return (
    <Workspace
      className="chats-demo"
      hidden={hidden}
      title="Chats"
      files={files}
      apply={apply}
      contact={contact}
      appearance={config}
      onChange={changeAppearance}
      onReset={reset}
      extraSwitches={<ChatSwitches config={config} onToggle={toggleSetting} />}
    >
      <div
        className="canvas chats-canvas"
        role="region"
        aria-label="Chats preview"
      >
        <ChatContainer
          {...container}
          className="messenger"
          data-pane={showList ? 'list' : 'chat'}
          onFocus={clearFocus}
        >
          <ChatSidebar {...sidebar} ref={inbox} tabIndex={-1}>
            <Search
              aria-description="Use the arrow keys to browse conversations, Enter to open and Escape to return to search."
              {...search}
            />
            <DialogList {...dialogs} />
          </ChatSidebar>
          {threads}
        </ChatContainer>
      </div>
    </Workspace>
  );
}

function useContacts() {
  const createMessage = useLocalMessage();
  const [layout, setLayout] = useState(() => parseChats(files['Chats.jsx']));
  const [now] = useState(Date.now);
  const [people, setPeople] = useState(() =>
    readChats(files['chats.json'], now),
  );

  const apply = useCallback(
    (file: FileName, source: string) => {
      if (file === 'Chats.jsx') {
        setLayout(parseChats(source));
        return;
      }
      const next = readChats(source, now);
      setPeople((previous) => mergeContacts(previous, next));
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

  function send(person: Contact, payload: SendPayload) {
    const message = createMessage(payload, person.messages, person.name);
    update(person.id, {
      typing: false,
      unreadCount: 0,
      ...messageHistory([...person.messages, message]),
    });
  }

  return { people, layout, apply, update, send };
}

function mergeContacts(previous: Contact[], next: Contact[]) {
  return next.map((person) => {
    const current = previous.find((p) => p.id === person.id);
    const local = current?.messages.filter((message) =>
      message.id.startsWith('local-'),
    );
    if (!local?.length) return person;

    return {
      ...person,
      typing: false,
      unreadCount: 0,
      ...messageHistory([...person.messages, ...local]),
    };
  });
}

function useInboxNavigation(
  people: Contact[],
  update: (id: string, patch: Partial<Contact>) => void,
  autoFocus: boolean,
) {
  const [selected, setSelected] = useState(people[0].id);
  const [opened, setOpened] = useState<string[]>([]);
  const index = Math.max(
    0,
    people.findIndex((person) => person.id === selected),
  );
  const active = people[index].id;
  const [showList, setShowList] = useState(true);
  const inbox = useRef<HTMLElement>(null);
  const returningByKeyboard = useRef(false);
  useLayoutEffect(() => {
    if (showList && returningByKeyboard.current) {
      returningByKeyboard.current = false;
      inbox.current?.focus({ preventScroll: true });
    }
  }, [showList]);
  // Consume each request on focus so the same card can be opened again.
  const [focusRequested, setFocusRequested] = useState(false);

  const open = useCallback(
    (id: string) => {
      setSelected(id);
      setOpened((current) =>
        current.includes(active) ? current : [...current, active],
      );
      update(id, { unreadCount: 0 });
      setShowList(false);
      setFocusRequested(autoFocus);
    },
    [active, autoFocus, update],
  );

  function back(keyboard: boolean) {
    returningByKeyboard.current = keyboard;
    setShowList(true);
    setFocusRequested(false);
  }

  function clearFocus() {
    if (focusRequested) setFocusRequested(false);
  }

  return {
    active,
    index,
    open,
    back,
    opened,
    showList,
    inbox,
    focusRequested,
    clearFocus,
  };
}

function useContactSearch(people: Contact[]) {
  const [query, setQuery] = useState('');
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

  return { query, setQuery, matches, filtered: term.length > 0 };
}

function useChatSettings() {
  const [config, setConfig] = useState(defaults);

  function changeAppearance(appearance: Appearance) {
    setConfig((current) => ({ ...current, ...appearance }));
  }

  function reset() {
    setConfig(defaults);
  }

  function toggleSetting(key: keyof typeof switches) {
    setConfig((current) => ({ ...current, [key]: !current[key] }));
  }

  return { config, changeAppearance, reset, toggleSetting };
}

function ChatSwitches({
  config,
  onToggle,
}: {
  config: Config;
  onToggle: (key: keyof typeof switches) => void;
}) {
  function renderSwitch(key: keyof typeof switches) {
    function toggle() {
      onToggle(key);
    }

    const title =
      key === 'attachments'
        ? 'Turning attachments off clears unsent files in this inbox.'
        : undefined;

    return (
      <label key={key} title={title}>
        {switches[key]}
        <input
          type="checkbox"
          role="switch"
          checked={config[key]}
          onChange={toggle}
        />
      </label>
    );
  }

  const keys = Object.keys(switches) as (keyof typeof switches)[];
  return keys.map(renderSwitch);
}

function useContactCard(config: Config) {
  return useCallback(
    ({ cardProps, item }: DialogCardRenderProps) => {
      const person = item as Contact;
      const latest = person.messages[person.messages.length - 1];
      const summary = {
        ...item,
        updatedAt: config.timestamps ? item.updatedAt : undefined,
        preview: config.previews ? item.preview : undefined,
      };

      return (
        <DialogCard
          {...cardProps}
          item={summary}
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
}
