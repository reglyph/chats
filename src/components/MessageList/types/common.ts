import type * as React from 'react';
import type { ChatScrollbarProps } from '../../ChatScrollbar/index.js';
import type {
  DateSeparators,
  MessageAnimation,
} from '../../ChatContainer/settings.js';
import type { Attachment, Quote } from '../../Message/index.js';

export type Delivery =
  | 'sending'
  | 'sent'
  | 'delivered'
  | 'seen'
  | 'failed'
  | 'unknown';

export type ChatMessage = {
  /** Stable row key within this conversation, including across retries. */
  id: string;
  text: string;
  /** ISO 8601 timestamp, including the time zone. */
  createdAt: string;
  author?: { id: string; name: string; avatarUrl?: string };
  attachment?: Attachment;
  /** Ordered files in one message. Takes precedence over attachment. */
  attachments?: readonly Attachment[];
  replyTo?: Quote;
  /** Replace the original content with a neutral placeholder. */
  unavailable?: boolean;
  /** Render a separator and start a fresh author group at this row. */
  separatorBefore?: React.ReactNode;
} & (
  | { type: 'incoming' | 'system'; delivery?: never; retryable?: never }
  | { type: 'outgoing'; delivery?: Delivery; retryable?: boolean }
);

export interface MessageRenderProps {
  message: ChatMessage;
  defaultNode: React.ReactNode;
}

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
  /** Receives the stable row key. The host resolves the original server ID. */
  onReply?: (id: string) => void;
  /** Further restrict which confirmed rows can receive replies. */
  canReply?: (message: ChatMessage) => boolean;
  /** Receives the original server ID, even when the row is outside the current page. */
  onOpenQuote?: (id: string) => void;
  /** Additional trusted HTTPS origins for file links and image previews. */
  trustedAttachmentOrigins?: readonly string[];
  /** Reports whether the latest row is in view. The host checks tab and panel visibility. */
  onAtEndChange?: (atEnd: boolean) => void;
  /** Restore the reading position on mount. Remount per conversation. */
  initialAnchor?: MessageAnchor;
  /** Save the first visible row and its shortcut, or clear both at the end. */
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
