import type { Delivery } from '../../../types/delivery.js';
import type { ChatMessage } from '../../../types/message.js';
import type * as React from 'react';
import type { ChatScrollbarProps } from '../../ChatScrollbar/index.js';
import type {
  DateSeparators,
  MessageAnimation,
} from '../../ChatProvider/index.js';
import type { Attachment, Quote } from '../../../types/index.js';

export interface MessageRenderProps {
  message: ChatMessage;
  defaultNode: React.ReactNode;
}

/** A position in one conversation. Save it before switching dialogs. */
export interface MessageAnchor {
  /** Stable row key within the conversation. */
  id: string;
  /** Row top relative to the viewport top, in CSS pixels. */
  offset: number;
  /** Restore the shortcut for messages received while reading history. */
  hasNewMessages?: true;
}

export type MessageListLabels = Record<
  | Delivery
  | 'empty'
  | 'loading'
  | 'older'
  | 'loadingOlder'
  | 'retry'
  | 'check'
  | 'jump',
  string
> & {
  reply?: string;
  you?: string;
  jumpToStart?: string;
  openQuote?: string;
  quoteUnavailable?: string;
  messageUnavailable?: string;
  openFile?: string;
  fileUnavailable?: string;
  previewUnavailable?: string;
  downloadFile?: string;
  closePreview?: string;
  nextImage?: string;
  previousImage?: string;
  today?: string;
  yesterday?: string;
};

/** Chronological, immutable rows and controls for paging, reading and replying. */
export interface MessageListProps extends Omit<
  ChatScrollbarProps,
  'children' | 'dangerouslySetInnerHTML'
> {
  messages: readonly ChatMessage[];
  /** Mount pages near the viewport. Off-screen rows are absent from find-in-page and the accessibility tree. */
  virtualize?: boolean;
  dateSeparators?: DateSeparators;
  messageAnimation?: MessageAnimation;
  labels?: Partial<MessageListLabels>;
  loading?: boolean;
  error?: React.ReactNode;
  onRetryLoad?: () => void;
  hasOlder?: boolean;
  loadingOlder?: boolean;
  olderError?: React.ReactNode;
  onLoadOlder?: () => void;
  /** Reports the row key. For unknown outcomes, only set retryable: true for idempotent writes. */
  onRetry?: (id: string) => void;
  /** Resolve an uncertain send without posting it again. */
  onCheckHistory?: (id: string) => void;
  /** Hides reply actions when false. Cancel any existing built-in reply or restore it before sending. */
  withReplies?: boolean;
  /** Replace built-in selection with a host handler. Receives the stable row key. */
  onReply?: (id: string) => void;
  /** Observe a reply or prevent its default before either handler runs. */
  onBeforeReply?: (
    id: string,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => void;
  /** Further restrict which confirmed rows can receive replies. */
  canReply?: (message: ChatMessage) => boolean;
  /** Receives the original server ID, even when the row is outside the current page. */
  onOpenQuote?: (id: string) => void;
  /** Exact HTTPS origins for absolute links, including same-origin URLs. Omit paths and trailing slashes. */
  trustedAttachmentOrigins?: readonly string[];
  /** Reports the bottom scroll position (within 1 CSS pixel). Check panel and tab visibility separately. */
  onAtEndChange?: (atEnd: boolean) => void;
  /** Restore the reading position on mount. Remount per conversation. */
  initialAnchor?: MessageAnchor;
  /** Save the first visible row. Clears when following the end without a pending new-message shortcut. */
  onAnchorChange?: (anchor: MessageAnchor | undefined) => void;
  /** Use a custom day boundary instead of the provider's time zone. */
  dayKey?: (createdAt: string) => string;
  /** Show a separator before the first message of each day. */
  formatDay?: (createdAt: string) => React.ReactNode;
  renderAvatar?: (props: MessageRenderProps) => React.ReactNode;
  renderState?: (props: {
    state: 'empty' | 'loading' | 'error' | 'older';
    defaultNode: React.ReactNode;
  }) => React.ReactNode;
  formatTime?: (createdAt: string) => React.ReactNode;
  formatFileSize?: (bytes: number) => string;
  renderReplyButton?: (
    props: MessageRenderProps & {
      buttonProps: React.ButtonHTMLAttributes<HTMLButtonElement>;
    },
  ) => React.ReactNode;
  renderQuote?: (
    props: MessageRenderProps & { quote: Quote },
  ) => React.ReactNode;
  renderAttachment?: (
    props: MessageRenderProps & { attachment: Attachment },
  ) => React.ReactNode;
  renderBody?: (props: MessageRenderProps) => React.ReactNode;
  renderMeta?: (props: MessageRenderProps) => React.ReactNode;
  renderMessage?: (props: MessageRenderProps) => React.ReactNode;
}

export type { Delivery } from '../../../types/delivery.js';

export type { ChatMessage } from '../../../types/message.js';
