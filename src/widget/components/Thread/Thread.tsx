import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ChatInput,
  Loader,
  MessageList,
  type MessageAnchor,
  type MessageListProps,
  type Quote,
} from '../../../index.js';
import type { ChatClient, Conversation } from '../../../client/index.js';
import type { WidgetLabels } from '../../types/common.js';
import { composerLabels } from '../../constants/labels.js';
import { useReadReceipts } from '../../hooks/useReadReceipts.js';
import { useDownloadFocus } from '../../hooks/useDownloadFocus.js';
import { FileRequest } from './FileRequest.js';

// Unlike the thread, the panel survives a session change.
function focusPanel(node: HTMLElement | null) {
  node?.closest<HTMLElement>('[part="panel"]')?.focus({ preventScroll: true });
}

interface ThreadProps {
  client: ChatClient;
  state: Conversation;
  labels: Required<WidgetLabels>;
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

export function Thread({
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

  useReadReceipts(client, state, list, atEnd, connected);
  const focusDownload = useDownloadFocus(rows);

  useLayoutEffect(() => {
    // Expiry removes this keyed thread. Check focus before the browser
    // drops it on body, leaving the host page and header controls alone.
    const input = editor.current;
    const history = list.current;
    return () => {
      if (client.getSnapshot().error?.scope !== 'session') return;
      if (input?.matches(':focus')) focusPanel(input);
      else if (history?.matches(':focus-within')) focusPanel(history);
    };
  }, [client]);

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
      onRetry(id) {
        focusPanel(list.current);
        client.retry(id);
      },
      renderAttachment({ message, attachment, defaultNode }) {
        const status = byKey.get(message.id)?.downloads?.get(attachment.id);
        if (status === 'loading')
          return <Loader compact label={labels.loadingFile} />;
        if (!status) return defaultNode;
        return (
          <FileRequest
            client={client}
            file={attachment}
            focusDownload={focusDownload}
            preview={connected && status === 'preview'}
            label={status === 'retry' ? labels.retryDownload : labels.loadFile}
          />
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
                : rejected === 'attachment'
                  ? labels.editWithoutFiles
                  : labels.editMessage}
            </button>
          </>
        );
      },
    } satisfies Partial<MessageListProps>;
  }, [client, labels, rows, busy, connected, focusDownload]);

  const checkHistory = useCallback(() => {
    focusPanel(list.current);
    void client.history('check');
  }, [client]);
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
            ? () => {
                focusPanel(list.current);
                if (expired || denied || !dialogId) void client.connect();
                else void client.history('initial');
              }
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
              onClick={() => {
                focusPanel(list.current);
                void (updateError ? client.poll() : client.markRead());
              }}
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
