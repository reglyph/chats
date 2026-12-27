import type * as React from 'react';
import type { Attachment } from './attachment.js';
import type { Quote } from './quote.js';
import type { Delivery } from './delivery.js';

/** A display row in MessageList. Only outgoing rows accept delivery and retryable. */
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
  /** Saved quote from the server. An unsent draft carries only replyToId. */
  replyTo?: Quote;
  /** Replace the original content with a neutral placeholder. */
  unavailable?: boolean;
  /** Render a separator and start a fresh author group at this row. */
  separatorBefore?: React.ReactNode;
} & (
  | { type: 'incoming' | 'system'; delivery?: never; retryable?: never }
  | { type: 'outgoing'; delivery?: Delivery; retryable?: boolean }
);
