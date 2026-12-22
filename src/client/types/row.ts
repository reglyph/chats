import type {
  ChatMessage,
  RemoteMessage,
  SendPayload,
} from '../../types/index.js';

export interface Row {
  message: ChatMessage;
  remote?: RemoteMessage;
  request?: SendPayload & { clientId: string };
  rejectedPart?: 'attachment' | 'replyTo';
  download?: 'loading' | 'retry';
  downloads?: Map<string, 'loading' | 'retry'>;
}
