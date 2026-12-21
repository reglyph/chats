import type {
  DraftAttachment,
  FilePolicy,
  Quote,
  SendPayload,
} from '@reglyph/chats';
import {
  DraftFile,
  Downloads,
  uploadError,
  validateFile,
  type Upload,
} from './files.js';
import { filesOf, outgoing, quoteOf, reconcile, type Row } from './messages.js';
import type { AdapterError, RemoteMessage, SupportAdapter } from './types.js';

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
  readError?: AdapterError;
}

function initial(dialogId = ''): Conversation {
  return { dialogId, draft: '', rows: [], loading: true, unreadCount: 0 };
}

class Dialog {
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

function normalize(error: unknown): AdapterError {
  if (error && typeof error === 'object') {
    const { scope, code, retryable, rejected } = error as Partial<AdapterError>;
    if (
      (scope === 'session' ||
        scope === 'dialog' ||
        scope === 'operation' ||
        scope === 'resource') &&
      typeof code === 'string' &&
      typeof retryable === 'boolean'
    ) {
      // Snapshot each failure, even when an adapter reuses its error object.
      return {
        scope,
        code,
        retryable,
        ...(typeof rejected === 'boolean' && { rejected }),
      };
    }
  }
  return { scope: 'operation', code: 'unavailable', retryable: true };
}

/** One client per signed-in user. The host schedules polls and reports visibility. */
export class ChatClient {
  private dialogs = new Map<string, Dialog>();
  private active?: Dialog;
  private selection = 0;
  private viewer = '';
  private policy?: FilePolicy;
  private session?: AbortController;
  private snapshot = initial();
  private listeners = new Set<() => void>();

  constructor(
    private adapter: SupportAdapter,
    private widgetId: string,
    private onDialogRevoked?: (id: string) => void,
  ) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  get viewerId() {
    return this.viewer;
  }

  private publish(state: Conversation) {
    this.snapshot = state;
    this.listeners.forEach((listener) => listener());
  }

  private update(dialog: Dialog, patch: Partial<Conversation>) {
    if (patch.rows) patch.rows = this.resolveContent(dialog, patch.rows);
    dialog.state = { ...dialog.state, ...patch };
    const reply = dialog.state.replyTo;
    if (reply && dialog.revoked.has(reply.id))
      dialog.state.replyTo = { id: reply.id, state: 'unavailable' };
    if (patch.rows || 'readError' in patch) {
      dialog.state.unreadCount = dialog.state.rows.filter(
        ({ message, remote }) =>
          message.type === 'incoming' &&
          !message.unavailable &&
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
    this.dialogs.forEach((dialog) => dialog.dispose());
    this.dialogs.clear();
    this.active = undefined;
    this.viewer = '';
    this.policy = undefined;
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
      this.policy = result.filePolicy;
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
      dialog = new Dialog(dialogId, this.policy);
      this.dialogs.set(dialogId, dialog);
    }
    if (this.active !== dialog) this.selection++;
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
      dialog.dispose();
      this.dialogs.delete(dialog.state.dialogId);
      this.onDialogRevoked?.(dialog.state.dialogId);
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

  private resolveContent(dialog: Dialog, rows: Row[]) {
    const files = new Set<string>();
    for (const { remote } of rows) {
      if (remote?.unavailable) dialog.revoked.add(remote.id);
      if (remote?.replyTo?.state === 'unavailable')
        dialog.revoked.add(remote.replyTo.id);
    }
    for (const { remote, message } of rows) {
      if (!(remote && dialog.revoked.has(remote.id)))
        for (const file of filesOf(message)) files.add(file.id);
    }
    dialog.downloads.clear(files);
    return rows.map((row) => {
      const { message, remote } = row;
      if (remote && !remote.unavailable && dialog.revoked.has(remote.id)) {
        return {
          ...row,
          remote: {
            ...remote,
            unavailable: true,
            body: '',
            replyTo: undefined,
            attachment: undefined,
            attachments: undefined,
          },
          message: {
            ...message,
            unavailable: true,
            text: '',
            replyTo: undefined,
            attachment: undefined,
            attachments: undefined,
          },
        };
      }
      let next = row;
      const quote = message.replyTo;
      if (quote?.state === 'available' && dialog.revoked.has(quote.id)) {
        const replyTo: Quote = { id: quote.id, state: 'unavailable' };
        next = {
          ...row,
          message: { ...message, replyTo },
          remote: remote && { ...remote, replyTo },
        };
      }
      const current = filesOf(message);
      if (!current.length) return next;
      const downloads = new Map<string, 'loading' | 'retry'>();
      const resolved = current.map((file) => {
        const { url, status } = dialog.downloads.resolve(
          file,
          dialog.context,
          this.adapter,
          () => this.update(dialog, { rows: dialog.state.rows }),
          (error, handle) => this.failed(dialog, error, handle),
        );
        if (status) downloads.set(file.id, status);
        return file.url === url ? file : { ...file, url };
      });
      return {
        ...next,
        downloads,
        download: downloads.get(resolved[0].id),
        message: {
          ...next.message,
          ...(message.attachments
            ? { attachments: resolved }
            : { attachment: resolved[0] }),
        },
      };
    });
  }

  async history(mode: 'initial' | 'older' | 'check') {
    const dialog = this.active;
    if (!dialog || dialog.fetching) return;
    const older = mode === 'older';
    const first = mode === 'initial';
    if (first ? dialog.after !== undefined : dialog.after === undefined) return;
    if (older && !dialog.before) return;
    let finished!: () => void;
    dialog.fetching = new Promise((resolve) => {
      finished = resolve;
    });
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
      if (first) dialog.advanceCursor(page);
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
      dialog.fetching = undefined;
      finished();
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
      const previous = dialog.readableSeq;
      dialog.advanceCursor(page);
      // The final event may already be visible from a partial history check.
      if (
        previous !== dialog.readableSeq ||
        rows !== dialog.state.rows ||
        dialog.state.updateError
      )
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

  setReply(key?: string) {
    const dialog = this.active;
    if (!dialog) return;
    const original = dialog.state.rows.find(
      ({ message }) => message.id === key,
    )?.remote;
    if (
      key !== undefined &&
      (!original || original.kind === 'system' || original.unavailable)
    )
      return;
    this.update(dialog, {
      replyTo: original && quoteOf(original),
      deleteError: undefined,
    });
  }

  async findOriginal(id: string) {
    const dialog = this.active;
    if (!dialog) return;
    const cursors = new Set<string>();
    const selection = this.selection;
    while (
      this.active === dialog &&
      selection === this.selection &&
      !dialog.revoked.has(id)
    ) {
      const row = dialog.state.rows.find(({ remote }) => remote?.id === id);
      if (row) return row.message.id;
      if (dialog.fetching) {
        await dialog.fetching;
        if (dialog.state.olderError) return;
        continue;
      }
      if (!dialog.before || cursors.has(dialog.before)) return;
      cursors.add(dialog.before);
      await this.history('older');
    }
    return undefined;
  }

  async deleteOriginal() {
    const dialog = this.active;
    const quote = dialog?.state.replyTo;
    if (
      !dialog ||
      quote?.state !== 'available' ||
      quote.author !== this.viewer ||
      !this.adapter.deleteMessage
    )
      return;
    try {
      await this.adapter.deleteMessage({
        ...dialog.context,
        messageId: quote.id,
      });
      if (dialog.abort.signal.aborted) return;
      dialog.revoked.add(quote.id);
      this.update(dialog, {
        rows: dialog.state.rows,
        ...(dialog.state.replyTo === quote && { deleteError: undefined }),
      });
      if (this.active === dialog) await this.poll();
    } catch (cause) {
      this.failed(dialog, cause, (deleteError) => {
        if (dialog.state.replyTo === quote)
          this.update(dialog, { deleteError });
      });
    }
  }

  private updateFiles(dialog: Dialog) {
    const attachments = dialog.files.map((file) => file.draft);
    this.update(dialog, {
      attachments,
      attachment: attachments.length === 1 ? attachments[0] : undefined,
    });
  }

  removeAttachment(index = 0) {
    const dialog = this.active;
    if (!dialog?.files[index]) return;
    dialog.files.splice(index, 1)[0].clear();
    this.updateFiles(dialog);
  }

  retryDownload(id: string) {
    const dialog = this.active;
    if (dialog?.downloads.retry(id))
      this.update(dialog, { rows: dialog.state.rows });
  }

  async selectFile(file: File, onUpload?: Upload) {
    return this.selectFiles([file], onUpload, true);
  }

  async selectFiles(files: File[], onUpload?: Upload, replace = false) {
    const dialog = this.active;
    const upload = onUpload ?? this.adapter.upload?.bind(this.adapter);
    if (
      !dialog ||
      dialog.after === undefined ||
      !this.policy ||
      !upload ||
      !files.length
    )
      return;
    const count = files.length + (replace ? 0 : dialog.files.length);
    if (this.policy.maxFiles && count > this.policy.maxFiles) return;
    if (replace) dialog.files.splice(0).forEach((item) => item.clear());
    const added = files.map(
      (file) => new DraftFile({ state: 'uploading', name: file.name }),
    );
    dialog.files.push(...added);
    await Promise.all(
      added.map((item, index) =>
        this.upload(dialog, item, files[index], upload),
      ),
    );
  }

  private async upload(
    dialog: Dialog,
    item: DraftFile,
    file: File,
    upload: Upload,
  ) {
    if (dialog.abort.signal.aborted || !dialog.files.includes(item)) return;
    const { name } = file;
    const error = validateFile(file, dialog.state.filePolicy!);
    if (error) {
      item.clear();
      item.draft = { state: 'failed', name, error, retryable: false };
      this.updateFiles(dialog);
      return;
    }
    const { signal, previewUrl } = item.start(file);
    item.draft = { state: 'uploading', name, previewUrl };
    this.updateFiles(dialog);
    if (signal.aborted) return;
    try {
      const result = await upload(file, {
        dialogId: dialog.state.dialogId,
        signal,
      });
      if (signal.aborted) return;
      item.draft = { state: 'ready', file: item.ready(result) };
      this.updateFiles(dialog);
    } catch (cause) {
      if (signal.aborted) return;
      this.failed(dialog, cause, (failure) => {
        const retryable = failure.scope === 'operation' && failure.retryable;
        if (retryable) item.retry = file;
        else item.clear();
        item.draft = {
          state: 'failed',
          name,
          retryable,
          error: uploadError(failure),
          previewUrl: retryable ? previewUrl : undefined,
        };
        this.updateFiles(dialog);
      });
    }
  }

  retryUpload(onUpload?: Upload, index = 0) {
    const dialog = this.active;
    const item = dialog?.files[index];
    const upload = onUpload ?? this.adapter.upload?.bind(this.adapter);
    if (!dialog || !item?.retry || !upload) return;
    return this.upload(dialog, item, item.retry, upload);
  }

  commit(payload: SendPayload) {
    const dialog = this.active;
    if (!dialog || dialog.after === undefined) return false;
    const { replyTo } = dialog.state;
    const ids =
      payload.attachmentIds ??
      (payload.attachmentId ? [payload.attachmentId] : []);
    if (
      replyTo?.state === 'unavailable' ||
      payload.files ||
      (payload.attachmentIds &&
        (!ids.length || payload.attachmentId !== undefined)) ||
      payload.attachmentId === '' ||
      (!payload.text.trim() && !ids.length) ||
      ids.length !== dialog.files.length ||
      new Set(ids).size !== ids.length ||
      dialog.files.some(
        ({ draft }, index) =>
          draft.state !== 'ready' || draft.file.id !== ids[index],
      ) ||
      payload.replyToId !== replyTo?.id
    )
      return false;
    const files = dialog.files
      .splice(0)
      .map(
        (item) =>
          item.release(
            item.draft.state === 'ready' ? item.draft.file : undefined,
          )!,
      );
    const row = outgoing(payload, {
      replyTo,
      ...(payload.attachmentIds
        ? { attachments: files }
        : { attachment: files[0] }),
    });
    this.update(dialog, {
      rows: [...dialog.state.rows, row],
      draft: '',
      replyTo: undefined,
      attachment: undefined,
      attachments: undefined,
      deleteError: undefined,
    });
    void this.send(dialog, row);
    return true;
  }

  retry(id: string) {
    const dialog = this.active;
    const row = dialog?.state.rows.find((item) => item.message.id === id);
    if (
      !dialog ||
      !row ||
      (row.message.delivery !== 'failed' &&
        row.message.delivery !== 'unknown') ||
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

  editRejected(id: string) {
    const dialog = this.active;
    if (!dialog) return;
    const { rows, draft, replyTo } = dialog.state;
    const row = rows.find((item) => item.message.id === id);
    if (!row?.rejectedPart || draft || replyTo || dialog.files.length) return;
    const attachments: DraftAttachment[] =
      row.rejectedPart === 'attachment'
        ? []
        : filesOf(row.message).map((file) => ({
            state: 'ready',
            file: dialog.downloads.forDraft(file),
          }));
    dialog.files.push(...attachments.map((item) => new DraftFile(item)));
    this.update(dialog, {
      rows: rows.filter((item) => item !== row),
      draft: row.message.text,
      replyTo: row.rejectedPart === 'replyTo' ? undefined : row.message.replyTo,
      attachments,
      attachment: attachments.length === 1 ? attachments[0] : undefined,
    });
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
        // Idempotency makes a retry safe, but cannot prove a write failed.
        const rejected = error.rejected === true;
        // A preview or a revoked quote can change while this POST is pending.
        const current = dialog.state.rows.find(
          (item) => item.request === row.request,
        );
        if (!current) return;
        const { replyTo } = current.message;
        const files = filesOf(current.message);
        const resource = error.scope === 'resource';
        const rejectedPart =
          resource && replyTo && error.code === 'QUOTE_UNAVAILABLE'
            ? 'replyTo'
            : resource && files.length
              ? 'attachment'
              : undefined;
        if (rejectedPart === 'replyTo' && replyTo)
          dialog.revoked.add(replyTo.id);
        if (rejectedPart === 'attachment')
          files.forEach((file) => dialog.downloads.deny(file.id));
        this.replace(dialog, current, {
          ...current,
          rejectedPart,
          message: {
            ...current.message,
            type: 'outgoing',
            delivery: rejected ? 'failed' : 'unknown',
            retryable: (safe || rejected) && error.retryable && !rejectedPart,
          },
        });
      });
    }
  }

  async markRead() {
    const dialog = this.active;
    if (!dialog) return;
    // Both sends and history checks can jump over incoming events.
    const last = dialog.state.rows
      .slice()
      .reverse()
      .find(
        ({ message }) => message.type === 'incoming' && !message.unavailable,
      )?.remote;
    if (!last || last.seq <= dialog.readSeq || last.seq > dialog.readableSeq)
      return;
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
