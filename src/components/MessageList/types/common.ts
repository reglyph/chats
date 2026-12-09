import type * as React from 'react';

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
>;

export interface MessageListProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'children' | 'dangerouslySetInnerHTML'
> {
  messages: readonly ChatMessage[];
  labels?: Partial<MessageListLabels>;
  loading?: boolean;
  error?: React.ReactNode;
  onRetryLoad?: () => void;
  hasOlder?: boolean;
  loadingOlder?: boolean;
  olderError?: React.ReactNode;
  onLoadOlder?: () => void;
  /** Reports the failed row key. Set retryable to false for permanent rejections. */
  onRetry?: (id: string) => void;
  /** Resolve an uncertain send without posting it again. */
  onCheckHistory?: (id: string) => void;
  /** Reports whether the latest row is in view. The host checks tab and panel visibility. */
  onAtEndChange?: (atEnd: boolean) => void;
  /** Use the host's calendar day for grouping. Defaults to the date in the supplied offset. */
  dayKey?: (createdAt: string) => string;
  /** Show a separator before the first message of each day. */
  formatDay?: (createdAt: string) => React.ReactNode;
  renderAvatar?: (props: MessageRenderProps) => React.ReactNode;
  renderState?: (props: {
    state: 'empty' | 'loading' | 'error' | 'older';
    defaultNode: React.ReactNode;
  }) => React.ReactNode;
  formatTime?: (createdAt: string) => React.ReactNode;
  renderBody?: (props: MessageRenderProps) => React.ReactNode;
  renderMeta?: (props: MessageRenderProps) => React.ReactNode;
  renderMessage?: (props: MessageRenderProps) => React.ReactNode;
}
