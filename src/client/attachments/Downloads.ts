import type { Attachment } from '../../types/index.js';
import type { Dialog } from '../conversations/Dialog.js';
import type { DialogActions } from '../types/actions.js';
import type { DownloadStatus } from '../types/row.js';

interface Entry {
  url?: string;
  status?: DownloadStatus;
  controller?: AbortController;
}

const maxConcurrent = 3;
const maxCachedBytes = 32 * 1024 * 1024;
const maxCachedFiles = 32;

/** Only the integration can turn a protected descriptor into a local URL. */
export class Downloads {
  private entries = new Map<string, Entry>();
  private requests = new Set<string>();
  private previews = new Map<string, Set<() => boolean>>();
  private running = new Set<AbortController>();
  private cached = new Map<string, number>();
  private bytes = 0;

  // Removing the rejected row releases its cached URL. Host URLs stay valid.
  forDraft(file: Attachment): Attachment {
    return file.url && this.entries.get(file.id)?.url === file.url
      ? { ...file, url: undefined }
      : file;
  }

  private release(id: string) {
    this.requests.delete(id);
    this.previews.delete(id);
    const entry = this.entries.get(id);

    entry?.controller?.abort();

    if (entry?.url) {
      URL.revokeObjectURL(entry.url);
      this.bytes -= this.cached.get(id)!;
      this.cached.delete(id);
    }

    this.entries.delete(id);
  }

  deny(id: string) {
    this.release(id);
    // Replayed history must not undo a denial.
    this.entries.set(id, {});
  }

  clear(active = new Set<string>()) {
    for (const id of this.entries.keys()) {
      if (!active.has(id)) this.release(id);
    }
  }

  resolve(file: Attachment, canDownload: boolean): Entry {
    const existing = this.entries.get(file.id);

    if (existing) return existing;
    if (!canDownload || file.url) return { url: file.url };

    const entry: Entry = {
      status:
        file.kind === 'image' && file.size <= maxCachedBytes
          ? 'preview'
          : 'idle',
    };

    this.entries.set(file.id, entry);

    return entry;
  }

  request(id: string, actions: DialogActions, dialog: Dialog) {
    const entry = this.entries.get(id);

    if (!entry?.status || entry.status === 'loading') return;

    this.previews.delete(id);
    this.requests.add(id);
    entry.status = 'loading';
    actions.update(dialog, { rows: dialog.state.rows });
    this.drain(actions, dialog);
  }

  preview(
    id: string,
    visible: () => boolean,
    actions: DialogActions,
    dialog: Dialog,
  ) {
    if (this.entries.get(id)?.status !== 'preview') return;

    // Keep the button mounted and observed until a transfer can actually start.
    const views = this.previews.get(id) ?? new Set<() => boolean>();

    views.add(visible);
    this.previews.set(id, views);
    this.drain(actions, dialog);

    return () => {
      views.delete(visible);

      if (!views.size && this.previews.get(id) === views)
        this.previews.delete(id);
    };
  }

  private drain(actions: DialogActions, dialog: Dialog) {
    while (this.running.size < maxConcurrent) {
      const id =
        this.requests.values().next().value ??
        this.previews.keys().next().value;

      if (id === undefined) return;

      const entry = this.entries.get(id)!;
      const views = this.previews.get(id);

      this.requests.delete(id);
      this.previews.delete(id);

      if (views && !Array.from(views).some((visible) => visible())) continue;

      this.start(id, entry, actions, dialog);
    }
  }

  private start(
    id: string,
    entry: Entry,
    actions: DialogActions,
    dialog: Dialog,
  ) {
    const controller = new AbortController();

    entry.controller = controller;
    this.running.add(controller);
    // Let history finish removing revoked files before starting the next transfer.
    // An adapter that ignores abort must not keep the slot indefinitely.
    const onAbort = () => queueMicrotask(finish);
    const finish = () => {
      if (!this.running.delete(controller)) return;

      controller.signal.removeEventListener('abort', onAbort);

      if (entry.controller === controller) entry.controller = undefined;

      this.drain(actions, dialog);
    };

    controller.signal.addEventListener('abort', onAbort);

    if (entry.status === 'preview') {
      entry.status = 'loading';
      actions.update(dialog, { rows: dialog.state.rows });

      if (controller.signal.aborted) return;
    }

    void this.fetch(id, entry, actions, dialog, controller.signal).finally(
      finish,
    );
  }

  private async fetch(
    id: string,
    entry: Entry,
    actions: DialogActions,
    dialog: Dialog,
    signal: AbortSignal,
  ) {
    const current = () => this.entries.get(id) === entry;

    try {
      const blob = await actions.adapter.download!({
        dialogId: dialog.state.dialogId,
        signal,
        attachmentId: id,
      });

      if (!current()) return;

      entry.url = URL.createObjectURL(blob);
      entry.status = undefined;

      // Keep a single oversized file usable until the next download.
      while (
        this.cached.size &&
        (this.bytes + blob.size > maxCachedBytes ||
          this.cached.size >= maxCachedFiles)
      ) {
        const oldest = this.cached.keys().next().value!;

        this.release(oldest);
        // An evicted preview needs a click so a large album cannot reload in a loop.
        this.entries.set(oldest, { status: 'idle' });
      }

      this.cached.set(id, blob.size);
      this.bytes += blob.size;
    } catch (cause) {
      if (!current()) return;

      actions.failed(dialog, cause, (error) => {
        entry.status =
          error.scope === 'operation' && error.retryable ? 'retry' : undefined;
      });
    }

    if (current()) actions.update(dialog, { rows: dialog.state.rows });
  }
}
