import type { DialogSummary, SupportAdapter } from '@reglyph/chats';

export type {
  AdapterError,
  DialogSummary,
  RemoteMessage,
  RequestContext,
  SupportAdapter,
} from '@reglyph/chats';

/** Only hosts with a conversation list need this operation. */
export interface InboxAdapter extends SupportAdapter {
  dialogs(input: { signal: AbortSignal }): Promise<DialogSummary[]>;
}
