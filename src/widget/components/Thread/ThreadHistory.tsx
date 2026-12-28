import { memo, useCallback } from 'react';
import { MessageList, type MessageAnchor } from '../../../index.js';
import type { Conversation } from '../../../client/index.js';
import { focusPanel } from './focus.js';
import { useThreadMessages } from './messages.js';
import { useThreadActions, type ActionProps } from './useThreadActions.js';

interface Props
  extends
    ActionProps,
    Pick<
      Conversation,
      | 'dialogId'
      | 'unreadCount'
      | 'loading'
      | 'error'
      | 'hasOlder'
      | 'loadingOlder'
      | 'olderError'
      | 'checking'
      | 'checkError'
    > {
  viewer: string;
  anchors: Map<string, MessageAnchor>;
  onAtEndChange: (atEnd: boolean) => void;
}

export const ThreadHistory = memo(function ThreadHistory(props: Props) {
  const {
    client,
    list,
    labels,
    rows,
    viewer,
    anchors,
    dialogId,
    loading,
    error,
    olderError,
    onAtEndChange,
  } = props;
  const messages = useThreadMessages(rows, viewer, labels);
  const actions = useThreadActions(props);
  const checkHistory = useCallback(() => {
    focusPanel(list.current);
    void client.history('check');
  }, [client, list]);
  const expired = error?.scope === 'session';
  const denied = error?.scope === 'dialog';
  const saved = anchors.get(dialogId);

  return (
    <MessageList
      {...actions}
      ref={list}
      aria-label={labels.messages}
      labels={expired ? { ...labels, retry: labels.reconnect } : labels}
      messages={messages}
      initialAnchor={
        saved && props.unreadCount ? { ...saved, hasNewMessages: true } : saved
      }
      onAnchorChange={(anchor) => {
        if (anchor) anchors.set(dialogId, anchor);
        else anchors.delete(dialogId);
      }}
      onAtEndChange={onAtEndChange}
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
      hasOlder={props.hasOlder}
      loadingOlder={props.loadingOlder}
      olderError={olderError && labels.olderError}
      onLoadOlder={
        olderError?.retryable === false
          ? undefined
          : () => void client.history('older')
      }
      onCheckHistory={
        props.checking || props.checkError?.retryable === false
          ? undefined
          : checkHistory
      }
    />
  );
});
