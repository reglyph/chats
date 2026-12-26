import * as React from 'react';
import { Replies } from '../../shared/quotes/replies.js';
import { useChatSettings, useToday } from '../ChatProvider/index.js';
import { messageList } from './message-list/message-list.js';
import { ChatScrollbar } from '../ChatScrollbar/index.js';
import { BodyRenderer } from './contexts/BodyRendererContext.js';
import { HistoryGroup } from './components/HistoryGroup/HistoryGroup.js';
import { createPageObserver } from './virtualization/lib/pageObserver.js';
import { HistoryPage } from './virtualization/components/HistoryPage/HistoryPage.js';
import { timeline } from './lib/timeline.js';
import { formatFileSize as fileSize } from '../../shared/attachments/utils/file.js';
import { Loader } from '../Loader/index.js';
import type { Group } from './lib/groupMessages.js';
import { useViewport } from './hooks/useViewport.js';
import { ReplyActions, useReplies } from './hooks/useReplies.js';
import type { MessageListProps } from './types/common.js';
import { defaults } from './constants/labels.js';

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
      withReplies,
      onReply,
      onBeforeReply,
      canReply,
      onOpenQuote,
      trustedAttachmentOrigins,
      ...rest
    } = props;
    const composer = React.useContext(Replies)?.target?.keyboard;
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
        canReply,
        onOpenQuote,
      ],
    );
    const observePage = React.useMemo(createPageObserver, []);
    const today = useToday(dateSeparators === 'relative' && !formatDay);
    const [history, setHistory] = React.useState(() => timeline(props, dayKey));
    const actions = useReplies({
      messages: history.rows,
      withReplies,
      onReply,
      onBeforeReply,
      canReply,
      id: rest.id,
    });
    const {
      viewport,
      content,
      handleScroll,
      loadOlder,
      jump,
      scrollable,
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
      !!actions,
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
                <button
                  type="button"
                  onClick={() => {
                    viewport.current?.focus({ preventScroll: true });
                    onRetryLoad();
                  }}
                >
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
                <button type="button" data-rg-older="" onClick={loadOlder}>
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
          data-rg-history={composer ? '' : undefined}
          tabIndex={composer ? -1 : 0}
          {...rest}
          ref={viewport}
          className={messageList({}, className)}
          onScroll={handleScroll}
        >
          <div ref={content}>
            {composer && scrollable && !status && (
              <div className={messageList('start')}>
                <button
                  type="button"
                  aria-label={labels.jumpToStart}
                  title={labels.jumpToStart}
                  onClick={() => {
                    const log = viewport.current!;
                    log.scrollTop = 0;
                    log.focus({ preventScroll: true });
                  }}
                >
                  <span aria-hidden="true">↑</span>
                </button>
              </div>
            )}
            {status && (
              <div className={messageList('state')}>
                {renderState ? renderState(status) : status.defaultNode}
              </div>
            )}
            <ReplyActions.Provider value={actions}>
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
            </ReplyActions.Provider>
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
              {!message.unavailable &&
                message.author?.name &&
                `${message.author.name}: `}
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
