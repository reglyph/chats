import { lastIncoming, markRead } from './conversations/markRead.js';
import { sendMessage } from './messages/send.js';
import { uploadFile } from './attachments/upload.js';
import { poll } from './conversations/poll.js';
import { history } from './conversations/history.js';
import { resolveContent } from './attachments/resolveContent.js';
import type {
  DraftAttachment,
  AdapterError,
  RemoteMessage,
  SupportAdapter,
  FilePolicy,
  SendPayload,
} from '../types/index.js';
import { Dialog, initial } from './conversations/Dialog.js';
import { normalize } from './session/normalizeError.js';
import { DraftFile } from './attachments/DraftFile.js';
import type { Upload } from './attachments/validateFile.js';
import type { Conversation } from './types/conversation.js';
import type { Row } from './types/row.js';
import { filesOf, quoteOf } from './messages/content.js';
import { outgoing } from './messages/outgoing.js';
import { reconcile } from './messages/reconcile.js';
import type { DialogActions } from './types/actions.js';

/** One client per signed-in user. The host schedules polls and reports visibility. */
export class ChatClient {
  private dialogs = new Map<string, Dialog>();
  private active?: Dialog;
  private selection = 0;
  private viewer = '';
  // Only an unsent draft survives expiry. Never retain files, quote text,
  // previous rows or requests with an unknown delivery outcome here.
  private interrupted?: {
    viewerId: string;
    dialogId: string;
    text: string;
    replyToId?: string;
  };
  private policy?: FilePolicy;
  private session?: AbortController;
  private snapshot = initial();
  private listeners = new Set<() => void>();

  private readonly actions: DialogActions;

  constructor(
    private adapter: SupportAdapter,
    private widgetId: string,
    private onDialogRevoked?: (id: string) => void,
  ) {
    this.actions = {
      adapter,
      update: this.update.bind(this),
      failed: this.failed.bind(this),
      merge: this.merge.bind(this),
      replace: this.replace.bind(this),
      updateFiles: this.updateFiles.bind(this),
    };
  }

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

    // A successful initial history is the first proof of access to this dialog.
    if (
      this.interrupted &&
      dialog.after !== undefined &&
      this.active === dialog
    )
      this.resumeDraft(dialog);

    const reply = dialog.state.replyTo;

    if (reply && patch.rows) {
      // A restored reply may first appear on an older page. Explicit
      // revocation always wins, even if a stale page still has the text.
      const original =
        !dialog.revoked.has(reply.id) &&
        patch.rows.find(({ remote }) => remote?.id === reply.id)?.remote;

      if (original && original.kind !== 'system')
        dialog.state.replyTo = quoteOf(original, reply);
      else if (reply.state === 'available')
        dialog.state.replyTo = { id: reply.id, state: 'unavailable' };
    }
    if (patch.rows || 'readError' in patch) {
      // A failure only blocks another automatic attempt for the same marker.
      const { rows, readError } = dialog.state;

      if (readError) {
        const target = lastIncoming(rows);

        if (target?.id !== readError.messageId || target.delivery === 'seen')
          dialog.state.readError = undefined;
      }

      dialog.state.unreadCount = rows.filter(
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

  private resumeDraft(dialog: Dialog) {
    const saved = this.interrupted;

    this.interrupted = undefined;
    const state = dialog.state;

    if (
      !saved ||
      saved.viewerId !== this.viewer ||
      saved.dialogId !== state.dialogId ||
      state.draft ||
      state.replyTo
    )
      return;

    state.draft = saved.text;
    const id = saved.replyToId;

    if (id) state.replyTo = { id, state: 'unavailable' };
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
    this.interrupted = undefined;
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
      if (session.signal.aborted) return;

      const failure = normalize(error);

      if (failure.scope === 'dialog') this.interrupted = undefined;

      this.publish({ ...initial(), loading: false, error: failure });
    }
  }

  async select(dialogId: string) {
    if (!this.viewer) return;
    if (
      this.interrupted &&
      (this.interrupted.viewerId !== this.viewer ||
        this.interrupted.dialogId !== dialogId)
    )
      this.interrupted = undefined;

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
      const current = this.active?.state;

      if (current?.draft || current?.replyTo) {
        this.interrupted = {
          viewerId: this.viewer,
          dialogId: current.dialogId,
          text: current.draft,
          replyToId: current.replyTo?.id,
        };
      }

      this.clear();
      this.publish({ ...initial(), loading: false, error });
    } else if (error.scope === 'dialog') {
      if (this.interrupted?.dialogId === dialog.state.dialogId)
        this.interrupted = undefined;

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
    return resolveContent(this.actions, dialog, rows);
  }

  async history(mode: 'initial' | 'older' | 'check') {
    return history(this.actions, this.active, mode);
  }

  async poll() {
    return poll(this.actions, this.active);
  }

  setDraft(text: string) {
    if (!this.active) return;

    this.interrupted = undefined;
    this.update(this.active, { draft: text });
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

  download(id: string) {
    const dialog = this.active;

    if (dialog) dialog.downloads.request(id, this.actions, dialog);
  }

  preview(id: string, visible: () => boolean) {
    const dialog = this.active;

    return dialog?.downloads.preview(id, visible, this.actions, dialog);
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
    return uploadFile(this.actions, dialog, item, file, upload);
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
    return sendMessage(this.actions, dialog, row, this.viewer);
  }

  async markRead() {
    return markRead(this.actions, this.active);
  }
}
