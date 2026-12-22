import type {
  AdapterError,
  Attachment,
  RequestContext,
  SupportAdapter,
} from '../../types/index.js';

interface Entry {
  url?: string;
  status?: 'loading' | 'retry';
}

/** Only the integration can turn a protected descriptor into a local URL. */
export class Downloads {
  private entries = new Map<string, Entry>();

  // Removing the rejected row releases its cached URL. Host URLs stay valid.
  forDraft(file: Attachment): Attachment {
    return file.url && this.entries.get(file.id)?.url === file.url
      ? { ...file, url: undefined }
      : file;
  }

  retry(id: string) {
    return this.entries.get(id)?.status === 'retry' && this.entries.delete(id);
  }

  deny(id: string) {
    const entry = this.entries.get(id);
    if (entry?.url) URL.revokeObjectURL(entry.url);
    this.entries.set(id, {});
  }

  clear(active = new Set<string>()) {
    for (const [id, entry] of this.entries) {
      if (active.has(id)) continue;
      if (entry.url) URL.revokeObjectURL(entry.url);
      this.entries.delete(id);
    }
  }

  resolve(
    file: Attachment,
    context: RequestContext,
    adapter: SupportAdapter,
    refresh: () => void,
    failed: (error: unknown, handle: (failure: AdapterError) => void) => void,
  ): Entry {
    const existing = this.entries.get(file.id);
    if (existing) return existing;
    if (!adapter.download || file.url) return { url: file.url };

    // Retain a failed entry so a replayed history page cannot undo a denial.
    const entry: Entry = { status: 'loading' };
    this.entries.set(file.id, entry);
    const current = () => this.entries.get(file.id) === entry;
    const download = adapter.download.bind(adapter);
    void Promise.resolve()
      .then(() =>
        current() ? download({ ...context, attachmentId: file.id }) : undefined,
      )
      .then((blob) => {
        if (!current() || !blob) return;
        entry.status = undefined;
        entry.url = URL.createObjectURL(blob);
        refresh();
      })
      .catch((cause) => {
        if (!current()) return;
        failed(cause, (error) => {
          entry.status =
            error.scope === 'operation' && error.retryable
              ? 'retry'
              : undefined;
          refresh();
        });
      });
    return entry;
  }
}
