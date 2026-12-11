import {
  useEffect,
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
  Loader,
} from '@reglyph/chats';
import { ChatClient } from '../../integration/reference/client';
import {
  createHttpAdapter,
  type Format,
  type Identity,
  type SendFailure,
} from '../../integration/reference/http';
import { Icon } from './Icon';
import { colors, personal, shop } from './data';
import './http.css';

const query = new URLSearchParams(location.search);
const widgetId = query.get('room') || 'store';
const date = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});

export function HttpDemo({ hidden }: { hidden: boolean }) {
  const profile = query.get('identity');
  const [identity, setIdentity] = useState<Identity>(
    profile === 'agent' || profile === 'guest' ? profile : 'visitor',
  );
  const [format, setFormat] = useState<Format>(
    query.get('format') === 'alternate' ? 'alternate' : 'standard',
  );
  const [safe, setSafe] = useState(true);
  const [paused, setPaused] = useState(false);
  const [dark, setDark] = useState(identity !== 'agent');
  const [fault, setFault] = useState<SendFailure | 'normal'>('normal');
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
          format={format}
          safe={safe}
          dark={dark}
          hidden={hidden}
          paused={paused}
          takeFailure={takeFailure}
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
              <option value="agent">Agent</option>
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
          <div className="switches">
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
  format: Format;
  safe: boolean;
  dark: boolean;
  hidden: boolean;
  paused: boolean;
  takeFailure: () => SendFailure | undefined;
}

function ConnectedChat({
  identity,
  format,
  safe,
  dark,
  hidden,
  paused,
  takeFailure,
}: Connection) {
  const [client] = useState(
    () =>
      new ChatClient(
        createHttpAdapter({
          baseUrl: import.meta.env.VITE_API_URL || 'http://127.0.0.1:4192',
          identity,
          format,
          idempotentSend: safe,
          nextFailure: takeFailure,
        }),
        widgetId,
      ),
  );
  const state = useSyncExternalStore(client.subscribe, client.getSnapshot);
  const { rows, dialogId, error, loading, readError, updateError, olderError } =
    state;
  const [atEnd, setAtEnd] = useState(false);
  const agent = identity === 'agent';
  const { avatar, heading } = agent ? personal : shop;
  const guest = agent && dialogId === 'b';
  const contact = guest ? 'Guest' : heading;
  const picture = guest ? undefined : avatar;
  const messages = useMemo(
    () =>
      rows.map(({ message }) =>
        message.author
          ? {
              ...message,
              author: {
                id: message.author.id,
                name: contact,
                avatarUrl: picture,
              },
            }
          : message,
      ),
    [rows, contact, picture],
  );
  const [visible, setVisible] = useState(!document.hidden);
  const connected = !hidden && visible && !loading && !error;

  useEffect(() => {
    void client.connect();
    const change = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', change);
    return () => {
      document.removeEventListener('visibilitychange', change);
      client.dispose();
    };
  }, [client]);

  useEffect(() => {
    if (!connected || paused || updateError) return;
    const poll = () => void client.poll();
    poll();
    const timer = setInterval(poll, 1200);
    return () => clearInterval(timer);
  }, [client, dialogId, connected, paused, updateError]);

  useEffect(() => {
    if (connected && atEnd && !readError) void client.markRead();
  }, [client, rows, atEnd, connected, readError]);

  const expired = error?.scope === 'session';
  const denied = error?.scope === 'dialog';
  const latestError = updateError || readError;
  return (
    <ChatContainer
      className="panel"
      aria-label="Live conversation"
      theme={dark ? 'dark' : 'light'}
      style={{ '--rg-accent': agent ? colors.Blue : colors.Red }}
    >
      <ChatHeader
        heading={contact}
        avatar={<Avatar decorative name={contact} src={picture} />}
        subtitle={
          error ? (
            'Disconnected'
          ) : loading ? (
            'Connecting…'
          ) : paused ? (
            'Polling paused'
          ) : state.unreadCount > 0 ? (
            <span>{state.unreadCount} unread</span>
          ) : (
            <span className="online">
              {agent ? 'Visitor' : 'Support agent'}
            </span>
          )
        }
        actions={
          agent &&
          dialogId && (
            <select
              aria-label="Conversation"
              value={dialogId}
              onChange={(event) => void client.select(event.target.value)}
            >
              <option value="a">Visitor</option>
              <option value="b">Guest</option>
            </select>
          )
        }
      />
      <MessageList
        key={dialogId}
        messages={messages}
        formatDay={(iso) => date.format(new Date(iso))}
        dayKey={utcDay}
        loading={loading}
        error={
          error &&
          (expired
            ? 'Session expired.'
            : denied
              ? 'Conversation unavailable.'
              : 'Could not load messages.')
        }
        labels={expired ? { retry: 'Reconnect' } : undefined}
        onRetryLoad={
          expired || error?.retryable
            ? () =>
                void (denied
                  ? client.select(dialogId)
                  : dialogId
                    ? client.history('initial')
                    : client.connect())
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
        value={state.draft}
        disabled={loading || !!error}
        maxLength={4000}
        onValueChange={(text) => client.setDraft(text)}
        onSend={(payload) => client.commit(payload)}
      />
    </ChatContainer>
  );
}

function utcDay(iso: string) {
  return new Date(iso).toISOString().slice(0, 10);
}
