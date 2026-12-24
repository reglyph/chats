import type {
  ChatMessage,
  RemoteMessage,
  SendPayload,
} from '../../types/index.js';

export type DownloadStatus = 'idle' | 'preview' | 'loading' | 'retry';

export interface Row {
  message: ChatMessage;
  remote?: RemoteMessage;
  request?: SendPayload & { clientId: string };
  rejectedPart?: 'attachment' | 'replyTo' | 'unknown';
  download?: DownloadStatus;
  downloads?: Map<string, DownloadStatus>;
}
