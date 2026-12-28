import type {
  DraftAttachment,
  FilePolicy,
  Quote,
  AdapterError,
} from '../../types/index.js';
import type { Row } from '../types/row.js';

export interface Conversation {
  dialogId: string;
  draft: string;
  replyTo?: Quote;
  attachment?: DraftAttachment;
  attachments?: DraftAttachment[];
  filePolicy?: FilePolicy;
  deleteError?: AdapterError;
  rows: Row[];
  /** Incoming rows in loaded history beyond the last read marker. */
  unreadCount: number;
  loading: boolean;
  loadingOlder?: boolean;
  hasOlder?: boolean;
  checking?: boolean;
  checkError?: AdapterError;
  error?: AdapterError;
  olderError?: AdapterError;
  updateError?: AdapterError;
  readError?: AdapterError & { messageId: string };
}
