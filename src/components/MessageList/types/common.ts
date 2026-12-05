import type * as React from 'react';
import type { MessageType } from '../../Message/index.js';

export interface ChatMessage {
  id: string;
  type: MessageType;
  text: string;
  /** ISO 8601 timestamp, including the time zone. */
  createdAt: string;
  author?: { id: string; name: string; avatarUrl?: string };
}

export interface MessageRenderProps {
  message: ChatMessage;
  defaultNode: React.ReactNode;
}

export interface MessageListProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'children' | 'dangerouslySetInnerHTML'
> {
  messages: readonly ChatMessage[];
  formatTime?: (createdAt: string) => React.ReactNode;
  renderBody?: (props: MessageRenderProps) => React.ReactNode;
  renderMeta?: (props: MessageRenderProps) => React.ReactNode;
  renderMessage?: (props: MessageRenderProps) => React.ReactNode;
}
