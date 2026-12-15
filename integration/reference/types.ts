import type {
  Attachment,
  FilePolicy,
  Quote,
  SendPayload,
} from '@reglyph/chats';

export type RemoteMessage = {
  id: string;
  clientId?: string;
  seq: number;
  version: number;
  body: string;
  createdAt: string;
  attachment?: Attachment;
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

export interface RequestContext {
  dialogId: string;
  signal: AbortSignal;
}

export interface DialogSummary {
  id: string;
  title: string;
  preview?: string;
  updatedAt?: string;
  unreadCount: number;
  status?: 'online' | 'offline' | 'dnd';
}

export interface AdapterError {
  scope: 'session' | 'dialog' | 'resource' | 'operation';
  code: string;
  retryable: boolean;
  /** True only when the server guarantees the write did not happen. */
  rejected?: boolean;
}

export interface SupportAdapter {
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
  deleteMessage?(input: RequestContext & { messageId: string }): Promise<void>;
  dispose?(): void;
}

/** Only hosts with a conversation list need this operation. */
export interface InboxAdapter extends SupportAdapter {
  dialogs(input: { signal: AbortSignal }): Promise<DialogSummary[]>;
}
