import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ChatContainer,
  ChatHeader,
  MessageList,
  ChatInput,
  Avatar,
  AvatarGroup,
  Status,
  Loader,
  type FilePolicy,
  type MessageAnchor,
  type Quote,
} from '@reglyph/chats';
import {
  ChatClient,
  type Conversation,
} from '../../integration/reference/client';
import type { Upload } from '../../integration/reference/files';
import {
  createHttpAdapter,
  type Format,
  type Identity,
  type SendFailure,
} from '../../integration/reference/http';
import { Inbox } from '../../integration/reference/inbox';
import { tabToSearch } from './inboxKeys';
import { extensions } from '../api/filePolicy.mjs';
import { AgentInbox } from './AgentInbox';
import { WidgetPreview } from './WidgetPreview';
import { Icon } from './Icon';
import { personal, shop } from './data';
import './http.css';

const query = new URLSearchParams(location.search);
const widgetId = query.get('room') || 'store';
const disconnected: Conversation = {
  dialogId: '',
  rows: [],
  draft: '',
  loading: false,
  unreadCount: 0,
};
type UploadMode = 'adapter' | 'custom' | 'off';

// Some systems report no MIME type for Office files or associate CSV with Excel.
// The API still checks the uploaded bytes.
const formats = new Map(
  Object.entries(extensions).map(([type, ext]) => ['.' + ext, type]),
);
formats.set('.jpeg', 'image/jpeg');

function pickerPolicy(policy?: FilePolicy) {
  if (!policy) return;
  const accept = [...policy.accept];
  for (const [extension, type] of formats) {
    if (policy.accept.includes(type)) accept.push(extension);
  }
  return { ...policy, accept };
}

function typedFile(file: File) {
  const suffix = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  const type = formats.get(suffix);
  if (
    !type ||
    (file.type &&
      file.type !== 'application/octet-stream' &&
      !(suffix === '.csv' && file.type === 'application/vnd.ms-excel'))
  )
    return file;
  return new File([file], file.name, { type, lastModified: file.lastModified });
}

// Example host policy: send a generic filename instead of the local name.
function privateNames(upload: Upload): Upload {
  return (file, context) => {
    const extension = extensions[file.type as keyof typeof extensions];
    const name = file.type.startsWith('image/')
      ? 'image.' + extension
      : file.type === 'text/plain'
        ? 'note.txt'
        : 'document.' + extension;
    return upload(new File([file], name, { type: file.type }), context);
  };
}

export default function HttpDemo({ hidden }: { hidden: boolean }) {
  const profile = query.get('identity');
  const [identity, setIdentity] = useState<Identity>(
    profile === 'agent' || profile === 'guest' ? profile : 'visitor',
  );
  const [format, setFormat] = useState<Format>(
    query.get('format') === 'alternate' ? 'alternate' : 'standard',
  );
  const [safe, setSafe] = useState(true);
  const [widget, setWidget] = useState(query.get('widget') === '1');
  const [paused, setPaused] = useState(false);
  const [dark, setDark] = useState(identity !== 'agent');
  const [fault, setFault] = useState<SendFailure | 'normal'>('normal');
  const [uploadMode, setUploadMode] = useState<UploadMode>('adapter');
  const [rejectFile, setRejectFile] = useState(false);
  const nextFile = useRef(false);
  const next = useRef<SendFailure | undefined>(undefined);
  const agent = identity === 'agent';
  const peer = agent ? 'visitor' : 'agent';
  const peerQuery = new URLSearchParams({
    view: 'http',
    room: widgetId,
    identity: peer,
    format: format === 'standard' ? 'alternate' : 'standard',
  });

  function takeFailure() {
    const failure = next.current;
    next.current = undefined;
    setFault('normal');
    return failure;
  }

  return (
    <section className="demo exchange" aria-label="HTTP chat" hidden={hidden}>
      <div className="canvas">
        <ConnectedChat
          key={[identity, format, safe].join('-')}
          identity={identity}
          widget={widget && !agent}
          format={format}
          safe={safe}
          dark={dark}
          hidden={hidden}
          paused={paused}
          takeFailure={takeFailure}
          uploadMode={uploadMode}
          takeUploadFailure={() => {
            const reject = nextFile.current;
            nextFile.current = false;
            setRejectFile(false);
            return reject;
          }}
        />
      </div>
      <div className="inspector">
        <div className="inspector-head">
          <h2>
            <Icon name="network" size={19} /> Connection
          </h2>
          <button
            type="button"
            className="reset"
            onClick={() => setDark(!dark)}
          >
            <Icon name={dark ? 'sun' : 'moon'} /> {dark ? 'Light' : 'Dark'}
          </button>
        </div>
        <div className="controls">
          <label>
            Identity
            <select
              value={identity}
              onChange={(event) => setIdentity(event.target.value as Identity)}
            >
              <option value="visitor">Visitor</option>
              <option value="agent">Agent · inbox</option>
              <option value="guest">Guest · separate chat</option>
            </select>
          </label>
          <label>
            API format
            <select
              value={format}
              onChange={(event) => setFormat(event.target.value as Format)}
            >
              <option value="standard">Standard</option>
              <option value="alternate">Alternate</option>
            </select>
          </label>
          <label>
            Next send
            <select
              value={fault}
              onChange={(event) => {
                const value = event.target.value as typeof fault;
                setFault(value);
                next.current = value === 'normal' ? undefined : value;
              }}
            >
              <option value="normal">Send normally</option>
              <option value="reject">Reject before saving</option>
              <option value="drop">Drop after saving</option>
            </select>
          </label>
          <label>
            Upload handler
            <select
              value={uploadMode}
              onChange={(event) =>
                setUploadMode(event.target.value as UploadMode)
              }
            >
              <option value="adapter">API adapter</option>
              <option value="custom">Custom · hide filenames</option>
              <option value="off">Disabled</option>
            </select>
          </label>
          <div className="switches">
            {!agent && (
              <label>
                Support widget
                <input
                  type="checkbox"
                  checked={widget}
                  onChange={(event) => setWidget(event.target.checked)}
                />
              </label>
            )}
            <label>
              Fail next upload
              <input
                type="checkbox"
                checked={rejectFile}
                disabled={uploadMode === 'off'}
                onChange={(event) => {
                  nextFile.current = event.target.checked;
                  setRejectFile(event.target.checked);
                }}
              />
            </label>
            <label>
              Idempotent sends
              <input
                type="checkbox"
                checked={safe}
                onChange={(event) => setSafe(event.target.checked)}
              />
            </label>
            <label>
              Pause polling
              <input
                type="checkbox"
                checked={paused}
                onChange={(event) => setPaused(event.target.checked)}
              />
            </label>
          </div>
          <small className="connection-note">
            Changing identity, format or idempotency starts a new session and
            clears drafts.
          </small>
        </div>
        <a
          className="custom-link"
          href={'?' + peerQuery}
          target="_blank"
          rel="noreferrer"
        >
          Open as {peer} <Icon name="external" />
        </a>
      </div>
    </section>
  );
}

interface Connection {
  identity: Identity;
  widget: boolean;
  format: Format;
  safe: boolean;
  dark: boolean;
  hidden: boolean;
  paused: boolean;
  takeFailure: () => SendFailure | undefined;
  uploadMode: UploadMode;
  takeUploadFailure: () => boolean;
}

function ConnectedChat({
  identity,
  widget,
  format,
  safe,
  dark,
  hidden,
  paused,
  takeFailure,
  uploadMode,
  takeUploadFailure,
}: Connection) {
  const [anchors] = useState(() => new Map<string, MessageAnchor>());
  const [{ client, customUpload, inbox }] = useState(() => {
    const adapter = createHttpAdapter({
      baseUrl:
        import.meta.env.MODE === 'landing'
          ? 'http://127.0.0.1:4193'
          : import.meta.env.VITE_API_URL || 'http://127.0.0.1:4192',
      identity,
      format,
      idempotentSend: safe,
      nextFailure: takeFailure,
      nextUploadFailure: takeUploadFailure,
    });
    const inbox = new Inbox(adapter);
    return {
      inbox,
      client: new ChatClient(adapter, widgetId, (id) => {
        anchors.delete(id);
        inbox.revoke(id);
      }),
      customUpload:
        adapter.upload && privateNames(adapter.upload.bind(adapter)),
    };
  });
  const panel = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [narrow, setNarrow] = useState(false);
  const [showList, setShowList] = useState(false);
  const [open, setOpen] = useState(false);
  const upload = uploadMode === 'custom' ? customUpload : undefined;
  const editor = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const navigation = useRef(0);
  const session = useSyncExternalStore(client.subscribe, client.getSnapshot);
  const summaries = useSyncExternalStore(inbox.subscribe, inbox.getSnapshot);
  const inboxExpired = summaries.error?.scope === 'session';
  // The list can detect expiry first. Hide the thread before effect cleanup.
  const state = inboxExpired ? disconnected : session;
  const { rows, dialogId, error, loading, readError, updateError, olderError } =
    state;
  const [atEnd, setAtEnd] = useState(false);
  const agent = identity === 'agent';
  const { avatar, heading } = agent ? personal : shop;
  const guest = agent && dialogId === 'b';
  const contact = guest ? 'Guest' : heading;
  const picture = guest ? undefined : avatar;
  const byKey = useMemo(
    () => new Map(rows.map((row) => [row.message.id, row])),
    [rows],
  );
  const messages = useMemo(
    () =>
      rows.map(({ message }) => ({
        ...message,
        replyTo: displayQuote(message.replyTo, identity, contact),
        author: message.author && {
          ...message.author,
          name: contact,
          avatarUrl: picture,
        },
      })),
    [rows, identity, contact, picture],
  );
  const [visible, setVisible] = useState(!document.hidden);
  const summary = summaries.items.find((item) => item.id === dialogId);
  const unreadCount =
    (agent || widget) && summary && !summaries.error && !paused
      ? summary.unreadCount
      : state.unreadCount;
  const expired = inboxExpired || error?.scope === 'session';
  const connected = !hidden && visible && !loading && !error && !expired;
  const listOnly = agent && narrow && showList && !!dialogId && !expired;
  const shown = !listOnly && (!widget || open);
  const watchInbox =
    (agent || widget) && !!dialogId && !expired && !hidden && visible;

  useLayoutEffect(() => {
    if (!agent || !panel.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry.contentRect.width) return;
      const compact = entry.contentRect.width < 630;
      setNarrow(compact);
      if (!compact) setShowList(false);
    });
    observer.observe(panel.current);
    return () => observer.disconnect();
  }, [agent]);

  function select(id: string) {
    if (id !== dialogId) {
      navigation.current++;
      setAtEnd(false);
      void client.select(id);
    }
    if (narrow) {
      setShowList(false);
      requestAnimationFrame(() => back.current?.focus({ preventScroll: true }));
    }
  }

  useEffect(() => {
    if (!expired) return;
    anchors.clear();
    if (inboxExpired) client.dispose();
    else inbox.dispose();
  }, [expired, inboxExpired, inbox, client, anchors]);

  useEffect(() => {
    if (!watchInbox || (paused && !inbox.getSnapshot().loading)) return;
    void inbox.refresh();
    return () => inbox.cancel();
  }, [inbox, watchInbox, paused, dialogId, rows, state.unreadCount]);

  useEffect(() => {
    if (!watchInbox || paused) return;
    const timer = setInterval(() => void inbox.poll(), 1500);
    return () => clearInterval(timer);
  }, [inbox, watchInbox, paused]);

  async function goToOriginal(id: string) {
    const attempt = ++navigation.current;
    const viewport = list.current;
    const initiator = document.activeElement;
    const key = await client.findOriginal(id);
    if (!key || !viewport) return;
    requestAnimationFrame(() => {
      if (
        attempt !== navigation.current ||
        viewport !== list.current ||
        initiator !== document.activeElement ||
        !viewport.getClientRects().length
      )
        return;
      const target = viewport.querySelector<HTMLElement>(
        `[data-message-id="${CSS.escape(key)}"]`,
      );
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'center' });
    });
  }

  useEffect(() => {
    void client.connect();
    const change = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', change);
    return () => {
      document.removeEventListener('visibilitychange', change);
      inbox.dispose();
      client.dispose();
    };
  }, [client, inbox]);

  useEffect(() => {
    if (!connected || paused || updateError) return;
    const poll = () => void client.poll();
    poll();
    const timer = setInterval(poll, 1200);
    return () => clearInterval(timer);
  }, [client, dialogId, connected, paused, updateError]);

  useEffect(() => {
    if (!connected || !shown || !atEnd || readError || !rows.length) return;
    const latest = list.current?.querySelector(
      `[data-message-id="${CSS.escape(rows[rows.length - 1].message.id)}"]`,
    );
    if (!latest) return;
    // The host page can scroll the entire conversation off screen.
    let stale = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (
        entry.isIntersecting &&
        !document.hidden &&
        !stale &&
        list.current?.contains(latest)
      )
        void client.markRead();
    });
    observer.observe(latest);
    return () => {
      stale = true;
      observer.disconnect();
    };
  }, [client, rows, atEnd, connected, shown, readError, widget]);

  const denied = error?.scope === 'dialog';
  const saved = anchors.get(dialogId);
  // A poll can finish while this conversation's list is unmounted.
  const initialAnchor =
    saved && state.unreadCount > 0
      ? { ...saved, hasNewMessages: true as const }
      : saved;
  const latestError = updateError || readError;
  const theme = dark ? 'dark' : 'light';
  const conversation = (
    <ChatContainer
      ref={panel}
      className={agent ? 'panel inbox-panel' : 'panel'}
      onKeyDown={agent ? tabToSearch : undefined}
      {...(widget ? {} : { theme, accent: agent ? 'blue' : 'red' })}
    >
      {agent && dialogId && !expired && (
        <AgentInbox
          snapshot={summaries}
          onRetry={() => void inbox.refresh()}
          activeId={dialogId}
          narrow={narrow}
          listOnly={listOnly}
          onSelect={select}
        />
      )}
      <div className="thread" hidden={listOnly}>
        <ChatHeader
          heading={contact}
          avatar={
            <>
              {agent && dialogId && narrow && (
                <button
                  className="inbox-back"
                  type="button"
                  ref={back}
                  onClick={() => setShowList(true)}
                >
                  Back
                </button>
              )}
              {widget ? (
                <AvatarGroup>
                  <Avatar decorative name={shop.heading} src={shop.avatar} />
                  <Avatar decorative name="Sam Reed" />
                </AvatarGroup>
              ) : (
                <Avatar decorative name={contact} src={picture} />
              )}
            </>
          }
          subtitle={
            error || expired ? (
              'Disconnected'
            ) : loading ? (
              'Connecting…'
            ) : paused ? (
              'Polling paused'
            ) : unreadCount > 0 ? (
              <span>{unreadCount} unread</span>
            ) : (
              <Status
                status={guest ? 'offline' : 'online'}
                label={agent ? undefined : 'Support agent'}
              />
            )
          }
        />
        <MessageList
          ref={list}
          key={dialogId}
          initialAnchor={initialAnchor}
          onAnchorChange={(anchor) => {
            if (anchor) anchors.set(dialogId, anchor);
            else anchors.delete(dialogId);
          }}
          messages={messages}
          loading={loading && !expired}
          error={
            (expired || error) &&
            (expired
              ? 'Session expired.'
              : denied
                ? 'Conversation unavailable.'
                : 'Could not load messages.')
          }
          labels={expired ? { retry: 'Reconnect' } : undefined}
          onRetryLoad={
            expired || error?.retryable
              ? () => {
                  if (expired || !dialogId) {
                    setShowList(false);
                    inbox.dispose();
                    void client.connect();
                  } else if (denied) void client.select(dialogId);
                  else void client.history('initial');
                }
              : undefined
          }
          hasOlder={state.hasOlder}
          loadingOlder={state.loadingOlder}
          olderError={olderError && 'Could not load older messages.'}
          onLoadOlder={
            !olderError || olderError.retryable
              ? () => void client.history('older')
              : undefined
          }
          onAtEndChange={setAtEnd}
          onReply={(id) => {
            client.setReply(id);
            editor.current?.focus();
          }}
          onOpenQuote={(id) => void goToOriginal(id)}
          renderAttachment={({ message, attachment, defaultNode }) => {
            const status = byKey.get(message.id)?.downloads?.get(attachment.id);
            if (status === 'loading')
              return <Loader compact label="Loading file" />;
            if (status === 'retry')
              return (
                <>
                  {defaultNode}
                  <button
                    type="button"
                    className="resource-action"
                    onClick={() => client.retryDownload(attachment.id)}
                  >
                    Retry download
                  </button>
                </>
              );
            return defaultNode;
          }}
          renderMeta={({ message, defaultNode }) => {
            if (message.delivery !== 'failed') return defaultNode;
            const part = byKey.get(message.id)?.rejectedPart;
            if (!part) return defaultNode;
            return (
              <>
                {defaultNode}
                <button
                  type="button"
                  className="resource-action"
                  disabled={
                    !!(
                      state.draft ||
                      state.replyTo ||
                      state.attachments?.length
                    )
                  }
                  onClick={() => {
                    client.editRejected(message.id);
                    editor.current?.focus();
                  }}
                >
                  {part === 'attachment'
                    ? (message.attachments?.length ?? 0) > 1
                      ? 'Edit without files'
                      : 'Edit without file'
                    : 'Edit without quote'}
                </button>
              </>
            );
          }}
          onRetry={(id) => client.retry(id)}
          onCheckHistory={
            state.checking || state.checkError?.retryable === false
              ? undefined
              : () => void client.history('check')
          }
        />
        {state.checking && <Loader compact label="Checking history" />}
        {error && !dialogId && !expired && (
          <div className="update-error">
            Start the local API with <code>npm run demo</code>.
          </div>
        )}
        {state.checkError &&
          rows.some((row) => row.message.delivery === 'unknown') && (
            <div className="update-error" role="alert">
              Could not check history.
            </div>
          )}
        {latestError && (
          <div className="update-error" role="alert">
            {updateError ? 'Updates paused.' : 'Could not mark as read.'}
            {latestError.retryable && (
              <button
                type="button"
                disabled={!updateError && !atEnd}
                onClick={() =>
                  void (updateError ? client.poll() : client.markRead())
                }
              >
                Retry
              </button>
            )}
          </div>
        )}
        <ChatInput
          key={'composer-' + dialogId}
          aria-description="Alt+Up moves to the latest reply button. Use the arrow keys to choose a message and Escape to return to your draft."
          ref={editor}
          replyTo={displayQuote(state.replyTo, identity, contact)}
          onClearReply={() => client.setReply()}
          renderReply={({ defaultNode }) => (
            <>
              {defaultNode}
              {state.replyTo?.state === 'available' &&
                state.replyTo.author === identity && (
                  <button
                    type="button"
                    className="resource-action"
                    onClick={() => void client.deleteOriginal()}
                  >
                    Delete original
                  </button>
                )}
            </>
          )}
          error={state.deleteError && 'Could not delete the original message.'}
          withAttachments={
            (uploadMode !== 'off' && !!state.filePolicy) ||
            !!state.attachments?.length
          }
          attachments={state.attachments ?? []}
          filePolicy={
            uploadMode === 'off' ? undefined : pickerPolicy(state.filePolicy)
          }
          onFilesSelect={
            uploadMode === 'off'
              ? undefined
              : (files) => void client.selectFiles(files.map(typedFile), upload)
          }
          onRetryUpload={
            uploadMode === 'off'
              ? undefined
              : (index) => void client.retryUpload(upload, index)
          }
          onRemoveAttachment={(index) => client.removeAttachment(index)}
          value={state.draft}
          disabled={loading || !!error || expired}
          maxLength={4000}
          onValueChange={(text) => client.setDraft(text)}
          onSend={(payload) => client.commit(payload)}
        />
      </div>
    </ChatContainer>
  );
  return widget ? (
    <WidgetPreview
      open={open}
      onOpenChange={setOpen}
      unreadCount={unreadCount}
      theme={theme}
    >
      {conversation}
    </WidgetPreview>
  ) : (
    conversation
  );
}

function displayQuote(
  quote: Quote | undefined,
  identity: Identity,
  contact: string,
) {
  if (quote?.state !== 'available') return quote;
  return { ...quote, author: quote.author === identity ? 'You' : contact };
}
