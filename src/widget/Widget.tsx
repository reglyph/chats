import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ChatContainer,
  ChatHeader,
  ChatInput,
  Loader,
  MessageList,
  SupportWidget,
} from '../index.js';
import type { MessageAnchor, MessageListProps, Quote } from '../index.js';
import type {
  ChatClient,
  Conversation,
} from '../../integration/reference/client.js';
import { composerLabels, widgetLabels } from './labels.js';
import type { WidgetAppearance, WidgetLabels } from './types.js';

interface Props {
  client: ChatClient;
  open: boolean;
  onOpenChange(open: boolean): void;
  uploads: boolean;
  view: Required<WidgetAppearance>;
}

function watchVisibility(update: () => void) {
  document.addEventListener('visibilitychange', update);
  return () => document.removeEventListener('visibilitychange', update);
}

function visible() {
  return !document.hidden;
}

export function Widget({ client, open, onOpenChange, uploads, view }: Props) {
  const state = useSyncExternalStore(client.subscribe, client.getSnapshot);
  const active = useSyncExternalStore(watchVisibility, visible);
  const connected = active && !state.loading && !state.error;
  const labels = useMemo(() => ({ ...widgetLabels, ...view.labels }), [view]);
  const attempts = useRef(0);
  const [anchors] = useState(() => new Map<string, MessageAnchor>());

  useEffect(() => {
    if (state.error) anchors.clear();
  }, [anchors, state.error]);

  // Keep the cursor current while minimized. The client serializes requests.
  useEffect(() => {
    if (!connected) return;
    const poll = () => {
      if (visible()) void client.poll();
    };
    if (state.updateError) {
      if (!state.updateError.retryable || attempts.current >= 2) return;
      const timer = setTimeout(poll, 2400 * 2 ** attempts.current++);
      return () => clearTimeout(timer);
    }
    attempts.current = 0;
    poll();
    const timer = setInterval(poll, 1200);
    return () => clearInterval(timer);
  }, [client, connected, state.updateError]);

  return (
    <SupportWidget
      lang={view.locale}
      theme={view.theme}
      open={open}
      onOpenChange={onOpenChange}
      unreadCount={state.unreadCount}
      labels={{
        ...labels,
        unread: (count) =>
          (count === 1 ? labels.unreadOne : labels.unread).replace(
            '{count}',
            String(count),
          ),
      }}
    >
      {open && (
        <ChatContainer locale={view.locale} aria-label={labels.panel}>
          <ChatHeader
            part="header"
            heading={labels.heading}
            subtitle={state.loading ? labels.connecting : undefined}
            actions={
              <button
                type="button"
                className="rg-widget-action"
                part="close"
                aria-label={labels.close}
                onClick={() => onOpenChange(false)}
              >
                <svg
                  aria-hidden="true"
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                >
                  <path d="m5 5 10 10M15 5 5 15" />
                </svg>
              </button>
            }
          />
          <Thread
            key={state.dialogId}
            client={client}
            state={state}
            labels={labels}
            uploads={uploads}
            connected={connected}
            anchors={anchors}
          />
        </ChatContainer>
      )}
    </SupportWidget>
  );
}

interface ThreadProps {
  client: ChatClient;
  state: Conversation;
  labels: WidgetLabels;
  uploads: boolean;
  connected: boolean;
  anchors: Map<string, MessageAnchor>;
}

function displayQuote(
  quote: Quote | undefined,
  viewer: string,
  labels: WidgetLabels,
) {
  if (quote?.state !== 'available') return quote;
  return {
    ...quote,
    author: quote.author === viewer ? labels.you : labels.heading,
  };
}

function Thread({
  client,
  state,
  labels,
  uploads,
  connected,
  anchors,
}: ThreadProps) {
  const { dialogId, rows, loading, error, updateError, readError, olderError } =
    state;
  const editor = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  const viewer = client.viewerId;
  const busy = !!(state.draft || state.replyTo || state.attachments?.length);
  const messages = useMemo(
    () =>
      rows.map(({ message }) => ({
        ...message,
        replyTo: displayQuote(message.replyTo, viewer, labels),
        author: message.author && { ...message.author, name: labels.heading },
      })),
    [rows, viewer, labels],
  );

  useEffect(() => {
    if (!connected || !atEnd || readError || !state.unreadCount || !rows.length)
      return;
    const latest = list.current?.querySelector(
      '[data-message-id="' +
        CSS.escape(rows[rows.length - 1].message.id) +
        '"]',
    );
    if (!latest) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && visible() && list.current?.contains(latest))
        void client.markRead();
    });
    observer.observe(latest);
    return () => observer.disconnect();
  }, [client, rows, atEnd, connected, readError, state.unreadCount]);

  const actions = useMemo(() => {
    const byKey = new Map(rows.map((row) => [row.message.id, row]));
    return {
      onReply(id) {
        client.setReply(id);
        editor.current?.focus();
      },
      async onOpenQuote(id) {
        const node = list.current;
        if (!node) return;
        const tree = node.getRootNode() as ShadowRoot;
        const origin = tree.activeElement;
        const key = await client.findOriginal(id);
        if (!key || !node.isConnected) return;
        requestAnimationFrame(() => {
          if (node !== list.current || tree.activeElement !== origin) return;
          const row = node.querySelector<HTMLElement>(
            '[data-message-id="' + CSS.escape(key) + '"]',
          );
          row?.focus({ preventScroll: true });
          row?.scrollIntoView({ block: 'center' });
        });
      },
      onRetry: (id) => client.retry(id),
      renderAttachment({ message, attachment, defaultNode }) {
        const status = byKey.get(message.id)?.downloads?.get(attachment.id);
        if (status === 'loading')
          return <Loader compact label={labels.loadingFile} />;
        if (status !== 'retry') return defaultNode;
        return (
          <button
            type="button"
            className="rg-widget-action"
            onClick={() => client.retryDownload(attachment.id)}
          >
            {labels.retryDownload} <bdi>{attachment.name}</bdi>
          </button>
        );
      },
      renderMeta({ message, defaultNode }) {
        const rejected = byKey.get(message.id)?.rejectedPart;
        if (message.delivery !== 'failed' || !rejected) return defaultNode;
        return (
          <>
            {defaultNode}
            <button
              type="button"
              className="rg-widget-action"
              disabled={busy}
              onClick={() => {
                client.editRejected(message.id);
                editor.current?.focus();
              }}
            >
              {rejected === 'replyTo'
                ? labels.editWithoutQuote
                : labels.editWithoutFiles}
            </button>
          </>
        );
      },
    } satisfies Partial<MessageListProps>;
  }, [client, labels, rows, busy]);

  const checkHistory = useCallback(
    () => void client.history('check'),
    [client],
  );
  const expired = error?.scope === 'session';
  const denied = error?.scope === 'dialog';
  const failure = updateError || readError;
  const policy = uploads ? state.filePolicy : undefined;
  const multiple = (policy?.maxFiles ?? 1) > 1;
  const drafts =
    state.attachments?.map((draft) =>
      draft.state === 'failed'
        ? {
            ...draft,
            error: draft.retryable ? labels.uploadFailed : labels.invalidFile,
          }
        : draft,
    ) ?? [];
  const saved = anchors.get(dialogId);
  return (
    <>
      <MessageList
        {...actions}
        ref={list}
        aria-label={labels.messages}
        labels={expired ? { ...labels, retry: labels.reconnect } : labels}
        messages={messages}
        initialAnchor={
          saved && state.unreadCount
            ? { ...saved, hasNewMessages: true }
            : saved
        }
        onAnchorChange={(anchor) => {
          if (anchor) anchors.set(dialogId, anchor);
          else anchors.delete(dialogId);
        }}
        onAtEndChange={setAtEnd}
        loading={loading}
        error={
          error &&
          (expired
            ? labels.expired
            : denied
              ? labels.denied
              : dialogId
                ? labels.historyError
                : labels.connectionError)
        }
        onRetryLoad={
          expired || error?.retryable
            ? () =>
                void (expired || denied || !dialogId
                  ? client.connect()
                  : client.history('initial'))
            : undefined
        }
        hasOlder={state.hasOlder}
        loadingOlder={state.loadingOlder}
        olderError={olderError && labels.olderError}
        onLoadOlder={
          olderError?.retryable === false
            ? undefined
            : () => void client.history('older')
        }
        onCheckHistory={
          state.checking || state.checkError?.retryable === false
            ? undefined
            : checkHistory
        }
      />
      {state.checking && <Loader compact label={labels.checking} />}
      {state.checkError && (
        <div role="alert" className="rg-widget-error">
          {labels.checkError}
        </div>
      )}
      {failure && (
        <div role="alert" className="rg-widget-error">
          {updateError ? labels.updateError : labels.readError}
          {failure.retryable && (
            <button
              type="button"
              className="rg-widget-action"
              disabled={!updateError && !atEnd}
              onClick={() =>
                void (updateError ? client.poll() : client.markRead())
              }
            >
              {labels.retry}
            </button>
          )}
        </div>
      )}
      <ChatInput
        ref={editor}
        part="input"
        aria-label={labels.input}
        placeholder={
          state.attachments?.length ? labels.caption : labels.placeholder
        }
        sendLabel={labels.send}
        labels={composerLabels(labels)}
        value={state.draft}
        onValueChange={(value) => client.setDraft(value)}
        onSend={(payload) => client.commit(payload)}
        disabled={loading || !!error}
        maxLength={4000}
        replyTo={displayQuote(state.replyTo, viewer, labels)}
        onClearReply={() => client.setReply()}
        withAttachments={!!policy}
        filePolicy={policy && { maxFiles: 1, ...policy }}
        attachment={multiple ? undefined : drafts[0]}
        attachments={multiple ? drafts : undefined}
        onFileSelect={
          policy && !multiple
            ? (file) => void client.selectFile(file)
            : undefined
        }
        onFilesSelect={
          multiple ? (files) => void client.selectFiles(files) : undefined
        }
        onRemoveAttachment={(index) => client.removeAttachment(index)}
        onRetryUpload={(index) => void client.retryUpload(undefined, index)}
      />
    </>
  );
}
