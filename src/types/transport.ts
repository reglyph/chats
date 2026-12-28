import type { Attachment, FilePolicy } from './attachment.js';
import type { Quote } from './quote.js';
import type { SendPayload } from './draft.js';

/** A versioned record from a support adapter. Use a stable id and positive integer seq and version. */
export type RemoteMessage = {
  id: string;
  clientId?: string;
  seq: number;
  version: number;
  body: string;
  createdAt: string;
  attachment?: Attachment;
  attachments?: Attachment[];
  replyTo?: Quote;
  unavailable?: boolean;
} & (
  | { kind: 'system'; senderId?: never; delivery?: never }
  | {
      kind?: 'message';
      senderId: string;
      delivery?: 'sent' | 'delivered' | 'seen';
    }
);

/** The current support conversation and a cancellation signal for this request. */
export interface RequestContext {
  dialogId: string;
  signal: AbortSignal;
}

/** Reject an adapter request with this shape to indicate what failed and whether retry is possible. */
export interface AdapterError {
  scope: 'session' | 'dialog' | 'resource' | 'operation';
  /** For rejected resource writes use QUOTE_UNAVAILABLE or ATTACHMENT_UNAVAILABLE. */
  code: string;
  retryable: boolean;
  /** True only when the server guarantees the write did not happen. */
  rejected?: boolean;
}

/** Session, history and delivery methods for a custom standalone widget backend. */
export interface SupportAdapter {
  /** True only when a repeat of the same clientId and payload cannot create a duplicate. */
  idempotentSend: boolean;
  openSession(input: { widgetId: string; signal: AbortSignal }): Promise<{
    viewerId: string;
    dialogId: string;
    filePolicy?: FilePolicy;
  }>;
  history(input: RequestContext & { before?: string; limit: number }): Promise<{
    items: RemoteMessage[];
    before: string | null;
    after: string;
  }>;
  changes(input: RequestContext & { after: string }): Promise<{
    items: RemoteMessage[];
    after: string;
  }>;
  send(
    input: RequestContext & SendPayload & { clientId: string },
  ): Promise<RemoteMessage>;
  read?(input: RequestContext & { messageId: string }): Promise<void>;
  upload?(file: File, context: RequestContext): Promise<Attachment>;
  download?(input: RequestContext & { attachmentId: string }): Promise<Blob>;
  /** Reserved. The standalone widget does not call this method. */
  deleteMessage?(input: RequestContext & { messageId: string }): Promise<void>;
  dispose?(): void;
}
