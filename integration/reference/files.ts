import type { Attachment, FilePolicy, DraftAttachment } from '@reglyph/chats';
import type { AdapterError, RequestContext, SupportAdapter } from './types.js';

export type Upload = NonNullable<SupportAdapter['upload']>;

export function validateFile(file: File, policy: FilePolicy) {
  if (!file.size) return 'This file is empty. Choose another file.';
  if (file.size > policy.maxBytes)
    return (
      'File too large. Maximum size is ' +
      policy.maxBytes.toLocaleString('en-US') +
      ' bytes.'
    );
  if (!policy.accept.includes(file.type))
    return 'Unsupported file type. Choose another file.';
  return undefined;
}

export function uploadError(error: AdapterError) {
  if (error.code === 'STORAGE_FULL') return 'The upload storage is full.';
  if (error.code === 'UNSUPPORTED_FILE')
    return 'Unsupported file format or contents.';
  if (error.code === 'FILE_TOO_LARGE') return 'File too large for this server.';
  if (error.scope === 'resource') return 'This file is unavailable.';
  if (error.retryable) return 'Upload failed. Try again or remove the file.';
  return 'Upload rejected. Check the file format and size.';
}

/** A new controller identifies each selection, including reselection of the same File. */
export class DraftFile {
  constructor(public draft: DraftAttachment) {}

  private operation?: AbortController;
  private preview?: string;
  private uploaded?: Attachment;
  retry?: File;

  start(file: File) {
    this.clear();
    this.operation = new AbortController();
    if (/^image\/(png|jpeg|gif|webp)$/.test(file.type))
      this.preview = URL.createObjectURL(file);
    return { signal: this.operation.signal, previewUrl: this.preview };
  }

  ready(result: Attachment) {
    this.uploaded = result;
    return this.preview ? { ...result, url: this.preview } : result;
  }

  release(file?: Attachment) {
    const result = this.uploaded ?? file;
    this.clear();
    return result;
  }

  clear() {
    this.operation?.abort();
    this.operation = undefined;
    this.uploaded = undefined;
    this.retry = undefined;
    if (this.preview) URL.revokeObjectURL(this.preview);
    this.preview = undefined;
  }
}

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
