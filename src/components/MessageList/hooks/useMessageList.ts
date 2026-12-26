import * as React from 'react';
import { formatFileSize as fileSize } from '../../../shared/attachments/utils/file.js';
import { Replies } from '../../../shared/quotes/replies.js';
import { useChatSettings } from '../../ChatProvider/index.js';
import { defaults } from '../constants/labels.js';
import type { MessageListProps } from '../types/common.js';
import type { Renderers } from '../types/renderers.js';
import { useReplies } from './useReplies.js';
import { useTimeline } from './useTimeline.js';
import { useViewport } from './useViewport.js';

export function useMessageList(props: MessageListProps) {
  const { clock } = useChatSettings();
  const {
    messages,
    virtualize = false,
    onScroll,
    onAtEndChange,
    initialAnchor,
    onAnchorChange,
    dayKey = clock.date,
    renderReplyButton,
    renderAttachment,
    renderQuote,
    renderMessage,
    renderMeta,
    renderAvatar,
    formatTime = clock.time,
    formatFileSize = fileSize,
    labels: overrides,
    loading,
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
    ...native
  } = props;
  const composer = React.useContext(Replies)?.target?.keyboard;
  const labels = React.useMemo(
    () => ({ ...defaults, ...overrides }),
    [overrides],
  );
  const options = React.useMemo<Renderers>(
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
  const history = useTimeline(
    { messages, virtualize, trustedAttachmentOrigins, loadingOlder, loading },
    dayKey,
  );
  const actions = useReplies({
    messages: history.rows,
    withReplies,
    onReply,
    onBeforeReply,
    canReply,
    id: native.id,
  });
  const view = useViewport(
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

  return {
    native,
    composer,
    history,
    actions,
    options,
    view,
    header: {
      empty: !messages.length,
      jumpToStart: composer && view.scrollable ? view.jumpToStart : undefined,
      loading,
      hasOlder,
      loadingOlder,
      olderError,
      onLoadOlder: onLoadOlder && view.loadOlder,
    },
  };
}
