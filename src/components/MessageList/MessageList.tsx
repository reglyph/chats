import * as React from 'react';
import { ChatScrollbar } from '../ChatScrollbar/index.js';
import { HistoryContent } from './components/HistoryContent/HistoryContent.js';
import { HistoryHeader } from './components/HistoryHeader/HistoryHeader.js';
import { HistoryUpdates } from './components/HistoryUpdates/HistoryUpdates.js';
import { ReplyFocus } from './components/ReplyFocus/ReplyFocus.js';
import { BodyRenderer } from './contexts/BodyRendererContext.js';
import { useMessageList } from './hooks/useMessageList.js';
import { ReplyActions } from './hooks/useReplies.js';
import { messageList } from './message-list/message-list.js';
import type { MessageListProps } from './types/common.js';

const History = React.forwardRef<HTMLDivElement, MessageListProps>(
  (props, ref) => {
    const {
      className,
      renderBody,
      renderState,
      error,
      onRetryLoad,
      formatDay,
      dateSeparators,
      messageAnimation,
      ...list
    } = props;
    const { native, composer, history, actions, options, view, header } =
      useMessageList(list);
    const {
      viewport,
      content,
      handleScroll,
      pinnedId,
      pageChanged,
      unread,
      jump,
    } = view;

    React.useImperativeHandle(ref, () => viewport.current!, [viewport]);
    const hidden =
      native.hidden ||
      native['aria-hidden'] === true ||
      native['aria-hidden'] === 'true';

    return (
      <>
        <ChatScrollbar
          role="log"
          aria-live="off"
          data-rg-history={composer ? '' : undefined}
          tabIndex={composer ? -1 : 0}
          {...native}
          ref={viewport}
          className={messageList({}, className)}
          onScroll={handleScroll}
        >
          <div ref={content}>
            <HistoryHeader
              {...header}
              labels={options.labels}
              error={error}
              onRetryLoad={onRetryLoad}
              renderState={renderState}
              viewport={viewport}
            />
            <ReplyActions.Provider value={actions}>
              <BodyRenderer.Provider value={renderBody}>
                <HistoryContent
                  history={history}
                  options={options}
                  pinnedId={pinnedId}
                  pageChanged={pageChanged}
                  formatDay={formatDay}
                  dateSeparators={dateSeparators}
                  messageAnimation={messageAnimation}
                />
              </BodyRenderer.Provider>
            </ReplyActions.Provider>
          </div>
        </ChatScrollbar>
        <ReplyFocus viewport={viewport} />
        <HistoryUpdates
          hidden={hidden}
          incoming={history.incoming}
          labels={options.labels}
          unread={unread}
          jump={jump}
        />
      </>
    );
  },
);

// Draft edits in the parent do not invalidate stable messages and renderers.
export const MessageList = React.memo(History);
MessageList.displayName = 'MessageList';
