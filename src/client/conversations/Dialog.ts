import type { FilePolicy, RemoteMessage } from '../../types/index.js';
import { DraftFile } from '../attachments/DraftFile.js';
import { Downloads } from '../attachments/Downloads.js';
import type { Conversation } from '../types/conversation.js';

export function initial(dialogId = ''): Conversation {
  return { dialogId, draft: '', rows: [], loading: true, unreadCount: 0 };
}

export class Dialog {
  state: Conversation;
  readonly abort = new AbortController();
  readonly files: DraftFile[] = [];
  readonly downloads = new Downloads();
  readonly revoked = new Set<string>();
  before: string | null = null;
  after?: string;
  polling = false;
  fetching?: Promise<void>;
  reading = false;
  pendingRead?: RemoteMessage;
  readSeq = 0;
  readableSeq = 0;

  constructor(dialogId: string, filePolicy?: FilePolicy) {
    this.state = { ...initial(dialogId), filePolicy };
  }

  dispose() {
    this.abort.abort();
    this.files.forEach((file) => file.clear());
    this.downloads.clear();
  }

  get context() {
    return { dialogId: this.state.dialogId, signal: this.abort.signal };
  }

  // Only the initial snapshot and subsequent events cover the change cursor.
  advanceCursor(page: { after: string; items: RemoteMessage[] }) {
    this.after = page.after;

    for (const row of page.items)
      this.readableSeq = Math.max(this.readableSeq, row.seq);
  }
}
