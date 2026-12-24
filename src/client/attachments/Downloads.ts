import type { Attachment } from '../../types/index.js';
import type { Dialog } from '../conversations/Dialog.js';
import type { DialogActions } from '../types/actions.js';
import type { DownloadStatus } from '../types/row.js';

interface Entry {
  url?: string;
  status?: DownloadStatus;
}

const maxConcurrent = 3;
const maxCachedBytes = 32 * 1024 * 1024;
const maxCachedFiles = 32;

/** Only the integration can turn a protected descriptor into a local URL. */
export class Downloads {
  private entries = new Map<string, Entry>();
  private queue = new Set<string>();
  private running = 0;
  private cached = new Map<string, number>();
  private bytes = 0;

  // Removing the rejected row releases its cached URL. Host URLs stay valid.
  forDraft(file: Attachment): Attachment {
    return file.url && this.entries.get(file.id)?.url === file.url
      ? { ...file, url: undefined }
      : file;
  }

  private release(id: string) {
    this.queue.delete(id);
    const entry = this.entries.get(id);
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
    entry.status = 'loading';
    this.queue.add(id);
    actions.update(dialog, { rows: dialog.state.rows });
    this.drain(actions, dialog);
  }

  private drain(actions: DialogActions, dialog: Dialog) {
    while (this.queue.size && this.running < maxConcurrent) {
      const id = this.queue.values().next().value!;
      this.queue.delete(id);
      this.running++;
      void this.fetch(id, this.entries.get(id)!, actions, dialog).finally(
        () => {
          this.running--;
          this.drain(actions, dialog);
        },
      );
    }
  }

  private async fetch(
    id: string,
    entry: Entry,
    actions: DialogActions,
    dialog: Dialog,
  ) {
    const current = () => this.entries.get(id) === entry;
    try {
      const blob = await actions.adapter.download!({
        ...dialog.context,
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
