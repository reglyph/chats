import type {
  Attachment,
  ChatTheme,
  FilePolicy,
  Quote,
  SendPayload,
} from '../components/index.js';
import type { widgetLabels } from './labels.js';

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

export interface RequestContext {
  dialogId: string;
  signal: AbortSignal;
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

export type WidgetLabels = typeof widgetLabels;

export interface WidgetAppearance {
  theme?: ChatTheme;
  locale?: string;
  /** Plain text. Use {count}, {author} and {size} in the corresponding templates. */
  labels?: Partial<WidgetLabels>;
}

export type WidgetOptions = WidgetAppearance & {
  widgetId: string;
} & (
    | { api: string; adapter?: never }
    | { adapter: SupportAdapter; api?: never }
  );

export interface WidgetHandle {
  open(): void;
  close(): void;
  /** Merge appearance settings. Destroy the instance before changing users. */
  update(options: WidgetAppearance): void;
  destroy(): void;
}

export interface ReglyphChats {
  readonly version: string;
  get(widgetId: string): WidgetHandle | undefined;
  mount(options: WidgetOptions): WidgetHandle;
}

declare global {
  interface Window {
    /** Available after loading the classic widget.js script. */
    ReglyphChats?: ReglyphChats;
  }
}
