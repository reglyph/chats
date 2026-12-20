import * as React from 'react';
import { useChatSettings, useToday } from '../ChatContainer/settings.js';
import { messageList } from './message-list/message-list.js';
import { ChatScrollbar } from '../ChatScrollbar/index.js';
import { BodyRenderer } from './bodyRenderer.js';
import { HistoryGroup } from './HistoryGroup.js';
import { createPageObserver } from './pageObserver.js';
import { HistoryPage } from './HistoryPage.js';
import { timeline } from './timeline.js';
import { formatFileSize as fileSize } from '../Message/file.js';
import { Loader } from '../Loader/index.js';
import type { Group } from './groups.js';
import { useViewport } from './useViewport.js';
import type { MessageListLabels, MessageListProps } from './types/common.js';

const defaults: Required<MessageListLabels> = {
  today: 'Today',
  yesterday: 'Yesterday',
  sending: 'Sending',
  sent: 'Sent',
  delivered: 'Delivered',
  seen: 'Seen',
  failed: 'Send failed',
  unknown: 'Confirmation pending',
  retry: 'Retry',
  check: 'Check history',
  reply: 'Reply',
  openQuote: 'Go to original message',
  quoteUnavailable: 'Original message unavailable',
  messageUnavailable: 'Message unavailable',
  openFile: 'Open',
  fileUnavailable: 'File unavailable',
  previewUnavailable: 'Image preview unavailable',
  downloadFile: 'Download',
  closePreview: 'Close preview',
  nextImage: 'Next image',
  previousImage: 'Previous image',
  loading: 'Loading messages',
  empty: 'No messages yet',
  older: 'Load older messages',
  loadingOlder: 'Loading older messages',
  jump: 'New messages',
};

const History = React.forwardRef<HTMLDivElement, MessageListProps>(
  (props, ref) => {
    const settings = useChatSettings();
    const { clock } = settings;
    const {
      messages,
      virtualize = false,
      className,
      onScroll,
      onAtEndChange,
      initialAnchor,
      onAnchorChange,
      dayKey = clock.date,
      dateSeparators = settings.dateSeparators,
      messageAnimation = settings.messageAnimation,
      formatDay,
      renderBody,
      renderReplyButton,
      renderAttachment,
      renderQuote,
      renderMessage,
      renderMeta,
      renderState,
      renderAvatar,
      formatTime = clock.time,
      formatFileSize = fileSize,
      labels: overrides,
      loading,
      error,
      onRetryLoad,
      hasOlder,
      loadingOlder,
      olderError,
      onLoadOlder,
      onRetry,
      onCheckHistory,
      onReply,
      canReply,
      onOpenQuote,
      trustedAttachmentOrigins,
      ...rest
    } = props;
    const labels = React.useMemo(
      () => ({ ...defaults, ...overrides }),
      [overrides],
    );
    const options = React.useMemo(
      () => ({
        labels,
        renderReplyButton,
        renderAttachment,
        renderQuote,
        renderMessage,
        renderMeta,
        renderAvatar,
        formatTime,
        formatFileSize,
        onRetry,
        onCheckHistory,
        onReply,
        canReply,
        onOpenQuote,
      }),
      [
        labels,
        renderReplyButton,
        renderAttachment,
        renderQuote,
        renderMessage,
        renderMeta,
        renderAvatar,
        formatTime,
        formatFileSize,
        onRetry,
        onCheckHistory,
        onReply,
        canReply,
        onOpenQuote,
      ],
    );
    const observePage = React.useMemo(createPageObserver, []);
    const today = useToday(dateSeparators === 'relative' && !formatDay);
    const [history, setHistory] = React.useState(() => timeline(props, dayKey));
    const {
      viewport,
      content,
      handleScroll,
      jump,
      unread,
      pinnedId,
      pageChanged,
    } = useViewport(
      {
        messages,
        virtualize,
        onScroll,
        onAtEndChange,
        initialAnchor,
        onAnchorChange,
        loading,
        hasOlder,
        onLoadOlder,
        loadingOlder,
        olderError,
      },
      history,
    );
    const pinnedPage = React.useMemo(
      () =>
        pinnedId === undefined
          ? -1
          : history.pages?.findIndex((page) =>
              page.groups.some((group) =>
                group.rows.some((row) => row.id === pinnedId),
              ),
            ),
      [history.pages, pinnedId],
    );
    React.useImperativeHandle(ref, () => viewport.current!, [viewport]);

    // Let React retry with current groups before calling any host renderers.
    if (
      history.messages !== messages ||
      !!history.pages !== virtualize ||
      history.dayKey !== dayKey ||
      history.trustedAttachmentOrigins !== trustedAttachmentOrigins ||
      history.loadingOlder !== loadingOlder ||
      history.loading !== loading
    ) {
      setHistory(timeline(props, dayKey, history));
      return null;
    }

    function dayLabel(iso: string) {
      if (formatDay) return formatDay(iso);
      if (dateSeparators === 'relative') {
        const difference = today - clock.day(iso);
        if (difference === 0) return labels.today;
        if (difference === 1) return labels.yesterday;
      }
      return clock.date(iso);
    }

    function renderGroup(group: Group) {
      return (
        <HistoryGroup
          key={group.key}
          group={group}
          options={options}
          day={
            group.startsDay && dateSeparators
              ? dayLabel(group.rows[0].createdAt)
              : null
          }
          animation={messageAnimation}
        />
      );
    }

    function state() {
      if (loading)
        return {
          state: 'loading',
          defaultNode: <Loader label={labels.loading} />,
        } as const;
      if (error)
        return {
          state: 'error',
          defaultNode: (
            <>
              <span role="alert">{error}</span>
              {onRetryLoad && (
                <button type="button" onClick={onRetryLoad}>
                  {labels.retry}
                </button>
              )}
            </>
          ),
        } as const;
      if (!messages.length)
        return { state: 'empty', defaultNode: labels.empty } as const;
      if (hasOlder)
        return {
          state: 'older',
          defaultNode: loadingOlder ? (
            <Loader compact label={labels.loadingOlder} />
          ) : (
            <>
              {olderError && <span role="alert">{olderError}</span>}
              {onLoadOlder && (
                <button type="button" onClick={onLoadOlder}>
                  {olderError ? labels.retry : labels.older}
                </button>
              )}
            </>
          ),
        } as const;
      return undefined;
    }
    const status = state();
    const hidden =
      rest.hidden ||
      rest['aria-hidden'] === true ||
      rest['aria-hidden'] === 'true';

    return (
      <>
        <ChatScrollbar
          role="log"
          aria-live="off"
          {...rest}
          ref={viewport}
          className={messageList({}, className)}
          onScroll={handleScroll}
        >
          <div ref={content}>
            {status && (
              <div className={messageList('state')}>
                {renderState ? renderState(status) : status.defaultNode}
              </div>
            )}
            <BodyRenderer.Provider value={renderBody}>
              {history.pages
                ? history.pages.map((page, index, pages) => {
                    return (
                      <HistoryPage
                        key={page.key}
                        observe={observePage}
                        count={page.count}
                        pinned={
                          index >= pages.length - 2 || index === pinnedPage
                        }
                        onResize={pageChanged}
                      >
                        {() => page.groups.map(renderGroup)}
                      </HistoryPage>
                    );
                  })
                : history.groups.map(renderGroup)}
            </BodyRenderer.Provider>
          </div>
        </ChatScrollbar>
        {unread && !hidden && (
          <div className={messageList('shortcut')}>
            <button type="button" onClick={jump}>
              {labels.jump}
            </button>
          </div>
        )}
        <div
          hidden={hidden}
          aria-live="polite"
          aria-relevant="additions"
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            overflow: 'hidden',
            clipPath: 'inset(50%)',
          }}
        >
          {history.incoming.map((message) => (
            <span key={message.id}>
              {message.unavailable
                ? labels.messageUnavailable
                : message.text ||
                  message.attachments?.map((file) => file.name).join(', ') ||
                  message.attachment?.name}
            </span>
          ))}
        </div>
      </>
    );
  },
);

// Draft edits in the parent do not invalidate stable messages and renderers.
export const MessageList = React.memo(History);
MessageList.displayName = 'MessageList';
