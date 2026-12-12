import type { SendPayload } from '@reglyph/chats';
import { outgoing, reconcile, type Row } from './messages.js';
import type { AdapterError, RemoteMessage, SupportAdapter } from './types.js';

export interface Conversation {
  dialogId: string;
  draft: string;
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
  readError?: AdapterError;
}

function initial(dialogId = ''): Conversation {
  return { dialogId, draft: '', rows: [], loading: true, unreadCount: 0 };
}

class Dialog {
  state: Conversation;
  readonly abort = new AbortController();
  before: string | null = null;
  after?: string;
  polling = false;
  fetching = false;
  reading = false;
  pendingRead?: RemoteMessage;
  readSeq = 0;

  constructor(dialogId: string) {
    this.state = initial(dialogId);
  }

  get context() {
    return { dialogId: this.state.dialogId, signal: this.abort.signal };
  }
}

function normalize(error: unknown): AdapterError {
  if (
    error &&
    typeof error === 'object' &&
    'scope' in error &&
    'code' in error &&
    'retryable' in error
  )
    return error as AdapterError;
  return { scope: 'operation', code: 'unavailable', retryable: true };
}

/** One client per signed-in user. The host schedules polls and reports visibility. */
export class ChatClient {
  private dialogs = new Map<string, Dialog>();
  private active?: Dialog;
  private viewer = '';
  private session?: AbortController;
  private snapshot = initial();
  private listeners = new Set<() => void>();

  constructor(
    private adapter: SupportAdapter,
    private widgetId: string,
  ) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  private publish(state: Conversation) {
    this.snapshot = state;
    this.listeners.forEach((listener) => listener());
  }

  private update(dialog: Dialog, patch: Partial<Conversation>) {
    dialog.state = { ...dialog.state, ...patch };
    if (patch.rows || 'readError' in patch) {
      dialog.state.unreadCount = dialog.state.rows.filter(
        ({ message, remote }) =>
          message.type === 'incoming' &&
          remote &&
          remote.seq > dialog.readSeq &&
          remote.delivery !== 'seen',
      ).length;
    }
    if (
      dialog.state.checkError &&
      !dialog.state.rows.some((row) => row.message.delivery === 'unknown')
    ) {
      dialog.state.checkError = undefined;
    }
    if (this.active === dialog) this.publish(dialog.state);
  }

  private clear() {
    this.session?.abort();
    this.dialogs.forEach((dialog) => dialog.abort.abort());
    this.dialogs.clear();
    this.active = undefined;
    this.viewer = '';
  }

  dispose() {
    this.clear();
    this.publish(initial());
    this.adapter.dispose?.();
  }

  async connect() {
    this.clear();
    this.publish(initial());
    const session = (this.session = new AbortController());
    try {
      const result = await this.adapter.openSession({
        widgetId: this.widgetId,
        signal: session.signal,
      });
      if (session.signal.aborted) return;
      this.viewer = result.viewerId;
      await this.select(result.dialogId);
    } catch (error) {
      if (!session.signal.aborted)
        this.publish({ ...initial(), loading: false, error: normalize(error) });
    }
  }

  async select(dialogId: string) {
    if (!this.viewer) return;
    let dialog = this.dialogs.get(dialogId);
    if (!dialog) {
      dialog = new Dialog(dialogId);
      this.dialogs.set(dialogId, dialog);
    }
    this.active = dialog;
    this.publish(dialog.state);
    if (dialog.after === undefined && !dialog.state.error && !dialog.fetching)
      await this.history('initial');
  }

  private failed(
    dialog: Dialog,
    cause: unknown,
    handle: (error: AdapterError) => void,
  ) {
    if (dialog.abort.signal.aborted) return;
    const error = normalize(cause);
    if (error.scope === 'session') {
      this.clear();
      this.publish({ ...initial(), loading: false, error });
    } else if (error.scope === 'dialog') {
      dialog.abort.abort();
      this.dialogs.delete(dialog.state.dialogId);
      if (this.active === dialog) {
        this.active = undefined;
        this.publish({
          ...initial(dialog.state.dialogId),
          loading: false,
          error,
        });
      }
    } else handle(error);
  }

  private merge(dialog: Dialog, messages: RemoteMessage[]) {
    return reconcile(dialog.state.rows, messages, this.viewer);
  }

  async history(mode: 'initial' | 'older' | 'check') {
    const dialog = this.active;
    if (!dialog || dialog.fetching) return;
    const older = mode === 'older';
    const first = mode === 'initial';
    if (first ? dialog.after !== undefined : dialog.after === undefined) return;
    if (older && !dialog.before) return;
    dialog.fetching = true;
    this.update(
      dialog,
      first
        ? { loading: true, error: undefined }
        : older
          ? { loadingOlder: true, olderError: undefined }
          : { checking: true, checkError: undefined },
    );
    try {
      const page = await this.adapter.history({
        ...dialog.context,
        limit: 30,
        before: older ? dialog.before! : undefined,
      });
      if (dialog.abort.signal.aborted) return;
      const rows = this.merge(dialog, page.items);
      // A retry check or an older page must never skip unprocessed events.
      if (first) dialog.after = page.after;
      if (first || older) dialog.before = page.before;
      this.update(dialog, {
        rows,
        hasOlder: dialog.before !== null,
        loading: false,
        loadingOlder: false,
        checking: false,
      });
    } catch (cause) {
      this.failed(dialog, cause, (error) =>
        this.update(
          dialog,
          first
            ? { loading: false, error }
            : older
              ? { loadingOlder: false, olderError: error }
              : { checking: false, checkError: error },
        ),
      );
    } finally {
      dialog.fetching = false;
    }
  }

  async poll() {
    const dialog = this.active;
    if (!dialog || dialog.after === undefined || dialog.polling) return;
    dialog.polling = true;
    try {
      const page = await this.adapter.changes({
        ...dialog.context,
        after: dialog.after,
      });
      if (dialog.abort.signal.aborted) return;
      const rows = this.merge(dialog, page.items);
      dialog.after = page.after;
      if (rows !== dialog.state.rows || dialog.state.updateError)
        this.update(dialog, { rows, updateError: undefined });
    } catch (cause) {
      this.failed(dialog, cause, (updateError) =>
        this.update(dialog, { updateError }),
      );
    } finally {
      dialog.polling = false;
    }
  }

  setDraft(text: string) {
    if (this.active) this.update(this.active, { draft: text });
  }

  commit(payload: SendPayload) {
    const dialog = this.active;
    if (!dialog || dialog.after === undefined || !payload.text.trim())
      return false;
    const row = outgoing(payload);
    this.update(dialog, { rows: [...dialog.state.rows, row], draft: '' });
    void this.send(dialog, row);
    return true;
  }

  retry(id: string) {
    const dialog = this.active;
    const row = dialog?.state.rows.find((item) => item.message.id === id);
    if (
      !dialog ||
      !row ||
      row.message.delivery !== 'failed' ||
      !row.message.retryable
    )
      return;
    const pending: Row = {
      ...row,
      message: { ...row.message, delivery: 'sending', retryable: false },
    };
    this.replace(dialog, row, pending);
    void this.send(dialog, pending);
  }

  private replace(dialog: Dialog, previous: Row, next: Row) {
    // A confirmation event may have replaced this exact attempt already.
    if (!dialog.state.rows.includes(previous)) return;
    this.update(dialog, {
      rows: dialog.state.rows.map((row) => (row === previous ? next : row)),
    });
  }

  private async send(dialog: Dialog, row: Row) {
    const safe = this.adapter.idempotentSend;
    try {
      const request = row.request!;
      const record = await this.adapter.send({ ...dialog.context, ...request });
      if (dialog.abort.signal.aborted) return;
      if (
        record.senderId !== this.viewer ||
        (record.clientId !== undefined && record.clientId !== request.clientId)
      )
        throw new Error('Unmatched confirmation');
      this.update(dialog, {
        rows: this.merge(dialog, [{ ...record, clientId: request.clientId }]),
      });
    } catch (cause) {
      this.failed(dialog, cause, (error) => {
        const failed = safe || error.rejected;
        this.replace(dialog, row, {
          ...row,
          message: {
            ...row.message,
            type: 'outgoing',
            delivery: failed ? 'failed' : 'unknown',
            retryable: Boolean(failed && error.retryable),
          },
        });
      });
    }
  }

  async markRead() {
    const dialog = this.active;
    if (!dialog) return;
    // An outgoing POST can jump past incoming events the viewer has yet to receive.
    const last = dialog.state.rows
      .slice()
      .reverse()
      .find((row) => row.message.type === 'incoming')?.remote;
    if (!last || last.seq <= dialog.readSeq) return;
    if (dialog.reading) {
      dialog.pendingRead = last;
      return;
    }
    dialog.reading = true;
    try {
      let target: RemoteMessage | undefined = last;
      while (target && target.seq > dialog.readSeq) {
        dialog.pendingRead = undefined;
        await this.adapter.read?.({ ...dialog.context, messageId: target.id });
        if (dialog.abort.signal.aborted) return;
        dialog.readSeq = target.seq;
        target = dialog.pendingRead;
      }
      this.update(dialog, { readError: undefined });
    } catch (cause) {
      this.failed(dialog, cause, (readError) =>
        this.update(dialog, { readError }),
      );
    } finally {
      dialog.reading = false;
    }
  }
}
