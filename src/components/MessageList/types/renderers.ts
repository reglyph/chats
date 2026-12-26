import type { MessageListLabels, MessageListProps } from './common.js';

export type Renderers = Pick<
  MessageListProps,
  | 'renderReplyButton'
  | 'renderAttachment'
  | 'renderQuote'
  | 'renderMessage'
  | 'renderMeta'
  | 'renderAvatar'
  | 'formatTime'
  | 'formatFileSize'
  | 'onRetry'
  | 'onCheckHistory'
  | 'canReply'
  | 'onOpenQuote'
> & {
  labels: Required<MessageListLabels>;
  formatTime: NonNullable<MessageListProps['formatTime']>;
  formatFileSize: NonNullable<MessageListProps['formatFileSize']>;
};
