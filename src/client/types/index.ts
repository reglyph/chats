import type { DialogSummary, SupportAdapter } from '../../types/index.js';

export type {
  AdapterError,
  DialogSummary,
  RemoteMessage,
  RequestContext,
  SupportAdapter,
} from '../../types/index.js';

/** Only hosts with a conversation list need this operation. */
export interface InboxAdapter extends SupportAdapter {
  dialogs(input: { signal: AbortSignal }): Promise<DialogSummary[]>;
}
